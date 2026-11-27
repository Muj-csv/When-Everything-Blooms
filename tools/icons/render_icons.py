"""Render the 0.3 item icons (D-040). Run from the repo root:

    python3 -I tools/icons/render_icons.py [--only id,id] [--px 48] [--scale 4]

Starts the icon dev server (tools/icons/vite.icons.config.mjs), opens tools/icons/icons.html in headless
Chrome (SwiftShader WebGL), renders every icon in icons.manifest.json at a low internal resolution
through the pixel post pass, upscales x4 nearest-neighbour and writes:
  public/icons/<id>.png, public/icons/icons.json       (shippable icons)
  docs/reference/s2/icons-quarantine/<id>.png          (quarantined pack items, never in public/)
  docs/reference/s2/icons-sheet.png                    (contact sheet, native-px grid shown at x4)
Asset packs are read as data only (.glb through an allow-listed route); nothing from them is executed.
"""
import base64
import io
import json
import os
import subprocess
import sys
import time
import urllib.request

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
PORT = 4191
PUBLIC = os.path.join(ROOT, "public", "icons")
QUAR = os.path.join(ROOT, "docs", "reference", "s2", "icons-quarantine")
SHEET = os.path.join(ROOT, "docs", "reference", "s2", "icons-sheet.png")
PAPER = (243, 232, 207, 255)
INK = (46, 34, 48, 255)


def arg(name, default):
    if name in sys.argv:
        return sys.argv[sys.argv.index(name) + 1]
    return default


def wait_http(url, timeout=60):
    end = time.time() + timeout
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    while time.time() < end:
        try:
            opener.open(url, timeout=2)
            return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError("icon server did not start: " + url)


def contact_sheet(rows, scale):
    cols = 6
    cell_w, cell_h = 48 * scale + 24, 48 * scale + 44
    n = len(rows)
    lines = (n + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell_w + 24, lines * cell_h + 64), PAPER)
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.load_default(size=14)
        small = ImageFont.load_default(size=11)
    except TypeError:  # older Pillow
        font = small = ImageFont.load_default()
    d.text((16, 14), "When Everything Blooms - 0.3 item icons (rendered from the pack models, D-040; kit = code-built, D-037)", fill=INK, font=font)
    d.text((16, 34), "48 px internal, game-palette snap, 1-px ink outline + crease, x%d nearest. Red tag = quarantined (not in public/)." % scale, fill=INK, font=small)
    for k, (spec, img) in enumerate(rows):
        x = 12 + (k % cols) * cell_w
        y = 60 + (k // cols) * cell_h
        tile = Image.new("RGBA", img.size, (233, 220, 190, 255))
        # a faint native-pixel checker so transparent pixels read as transparent
        td = ImageDraw.Draw(tile)
        for ty in range(0, img.size[1], scale * 8):
            for tx in range(0, img.size[0], scale * 8):
                if (tx // (scale * 8) + ty // (scale * 8)) % 2 == 0:
                    td.rectangle([tx, ty, tx + scale * 8 - 1, ty + scale * 8 - 1], fill=(238, 227, 200, 255))
        tile.alpha_composite(img)
        sheet.alpha_composite(tile, (x + 12, y))
        src = spec.get("pack", "kit") + ("/" + spec["model"] if spec.get("model") else ":" + spec.get("kit", ""))
        d.text((x + 12, y + img.size[1] + 4), spec["label"], fill=INK, font=font)
        d.text((x + 12, y + img.size[1] + 22), src, fill=(93, 79, 99, 255) if not spec.get("quarantine") else (176, 58, 46, 255), font=small)
    return sheet


def main():
    px = int(arg("--px", "48"))
    scale = int(arg("--scale", "4"))
    only = set(arg("--only", "").split(",")) - {""}
    manifest = json.load(open(arg("--manifest", os.path.join(HERE, "icons.manifest.json"))))
    specs = [s for s in manifest["icons"] if not only or s["id"] in only]
    os.makedirs(PUBLIC, exist_ok=True)
    os.makedirs(QUAR, exist_ok=True)
    server = subprocess.Popen(
        ["npx", "vite", "--config", "tools/icons/vite.icons.config.mjs"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )
    base = "http://127.0.0.1:%d/tools/icons/icons.html" % PORT
    rows = []
    try:
        wait_http(base)
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-proxy-server"],
            )
            page = browser.new_page(viewport={"width": 400, "height": 400})
            logs = []
            page.on("console", lambda m: logs.append(m.type + ": " + m.text))
            page.on("pageerror", lambda e: logs.append("pageerror: " + str(e)))
            page.goto(base)
            page.wait_for_function("window.__icons && window.__icons.ready === true", timeout=120000)
            for spec in specs:
                s = dict(spec)
                s.setdefault("px", px)
                res = page.evaluate("(s) => window.__icons.render(s)", s)
                raw = Image.open(io.BytesIO(base64.b64decode(res["url"].split(",", 1)[1]))).convert("RGBA")
                big = raw.resize((raw.width * scale, raw.height * scale), Image.NEAREST)
                out_dir = arg("--out", QUAR if spec.get("quarantine") else PUBLIC)
                big.save(os.path.join(out_dir, spec["id"] + ".png"), optimize=True)
                rows.append((spec, big))
                print("icon", spec["id"], "px", res["px"], "opaque", res["opaque"], "->", os.path.relpath(out_dir, ROOT))
            for line in logs:
                if "error" in line.lower():
                    print(line)
            browser.close()
    finally:
        server.terminate()
    if only or "--manifest" in sys.argv:
        if "--sheet" in sys.argv:
            contact_sheet(rows, scale).save(arg("--sheet", SHEET), optimize=True)
        return
    keep = {s["id"] + ".png" for s, _ in rows}
    for d in (PUBLIC, QUAR):
        for f in os.listdir(d):
            if f.endswith(".png") and f not in keep:
                os.remove(os.path.join(d, f))  # stale icon from an earlier manifest
    shipped = [
        {
            "id": s["id"], "label": s["label"], "category": s["category"], "file": "icons/%s.png" % s["id"],
            "size": [px * scale, px * scale], "nativePx": px,
            "source": {"pack": s["pack"], "model": s["model"] + ".glb"} if s.get("pack") else {"kit": "src/render/character/items.ts:" + s["kit"]},
        }
        for s, _ in rows if not s.get("quarantine")
    ]
    with open(os.path.join(PUBLIC, "icons.json"), "w") as f:
        json.dump({
            "schema": 1, "generated": "tools/icons/render_icons.py", "decision": "D-040",
            "post": "palette snap (src/render/materials/palette.ts) + 1-px ink outline + crease, x%d nearest" % scale,
            "licence": "pack icons inherit their pack's LICENSES.md row; public links wait for it (D-037)",
            "icons": shipped,
            "quarantined": [s["id"] for s, _ in rows if s.get("quarantine")],
        }, f, indent=1)
    contact_sheet(rows, scale).save(SHEET, optimize=True)
    print("wrote", len(shipped), "icons to public/icons/,", len(rows) - len(shipped), "quarantined; sheet", os.path.relpath(SHEET, ROOT))


if __name__ == "__main__":
    main()
