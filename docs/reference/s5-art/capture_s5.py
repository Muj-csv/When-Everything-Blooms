"""S5 farm art capture. Run from the repo root:  python3 -I docs/reference/s5-art/capture_s5.py [name.png ...]

Starts the lab's Vite dev server (docs/reference/s5-art/vite.lab.config.mjs), opens farm-lab.html in headless
Chrome (SwiftShader WebGL) and saves the stills listed in SHOTS to docs/reference/s5-art/, then composes the strips
(day cycle, harvest pop) with PIL. Prints draws / triangles per shot and the crop triangle budget.
"""
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "docs", "reference", "s5-art")
PORT = 4193
BASE = "http://127.0.0.1:%d/docs/reference/s5-art/farm-lab.html" % PORT
TREE_BASE = "http://127.0.0.1:%d/docs/reference/s5-art/tree-sheet.html" % PORT
SHEET = (1600, 1300)

DESK = (1280, 720)
PHONE = (390, 844)
DAY = [(360, "06:00 dawn"), (780, "13:00 day"), (1050, "17:30 golden"), (1140, "19:00 dusk"), (1260, "21:00 night"), (1560, "02:00")]
POP = [0.0, 0.067, 0.133, 0.2, 0.267, 0.333, 0.4, 0.533]

SHOTS = [
    # (file, query, viewport)
    ("s5-lineup-z0.png", "view=lineup&zoom=0&minute=780", DESK),
    ("s5-lineup-night-z0.png", "view=lineup&zoom=0&minute=1260", DESK),
    ("s5-field-z0.png", "view=field&zoom=0&minute=780", DESK),
    ("s5-field-z1.png", "view=field&zoom=1&minute=780", DESK),
    ("s5-field-z2.png", "view=field&zoom=2&minute=780", DESK),
    ("s5-field-phone-z2.png", "view=field&zoom=2&minute=780&phone=1", PHONE),
    ("s5-field-phone-z1.png", "view=field&zoom=1&minute=780&phone=1", PHONE),
    ("s5-field-night-z2.png", "view=field&zoom=2&minute=1260&fz=36", DESK),
] + [("day-%04d.png" % m, "view=field&zoom=2&minute=%d&fz=36" % m, DESK) for m, _ in DAY] \
  + [("pop-%03d.png" % int(p * 1000), "view=pop&zoom=0&minute=780&labels=0&popt=%g" % p, DESK) for p in POP] \
  + [("s5-trees-sheet.png", "set=trees", SHEET), ("s5-pines-sheet.png", "set=pines", SHEET)]

TMP = "/tmp/isla-s5-frames"


def wait_http(url, timeout=60):
    end = time.time() + timeout
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    while time.time() < end:
        try:
            opener.open(url, timeout=3)
            return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError("lab server did not start: " + url)


def font(size):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def strip(files, labels, out, crop=None, cols=None, scale=1.0):
    ims = [Image.open(f).convert("RGB") for f in files]
    if crop:
        ims = [im.crop(crop) for im in ims]
    if scale != 1.0:
        ims = [im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS) for im in ims]
    cols = cols or len(ims)
    rows = (len(ims) + cols - 1) // cols
    w, h = ims[0].size
    pad, cap = 6, 26
    sheet = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + pad + cap) + pad), (243, 232, 207))
    d = ImageDraw.Draw(sheet)
    f = font(15)
    for k, (im, lab) in enumerate(zip(ims, labels)):
        x = pad + (k % cols) * (w + pad)
        y = pad + (k // cols) * (h + pad + cap)
        sheet.paste(im, (x, y + cap))
        d.text((x + 4, y + 4), lab, fill=(58, 42, 63), font=f)
    sheet.save(out)
    print("saved", os.path.relpath(out, ROOT))


def main():
    only = [a for a in sys.argv[1:] if a.endswith(".png")]
    os.makedirs(TMP, exist_ok=True)
    server = subprocess.Popen(
        ["npx", "vite", "--config", os.path.join(OUT, "vite.lab.config.mjs")],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True,
    )
    stats = {}
    try:
        wait_http(BASE)
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-proxy-server"],
            )
            logs = []
            pages = {}
            for name, query, vp in SHOTS:
                if only and name not in only:
                    continue
                page = pages.get(vp)
                if page is None:
                    page = browser.new_page(viewport={"width": vp[0], "height": vp[1]}, device_scale_factor=1)
                    page.on("console", lambda m: logs.append(m.type + ": " + m.text))
                    page.on("pageerror", lambda e: logs.append("pageerror: " + str(e)))
                    pages[vp] = page
                page.goto((TREE_BASE if "-sheet" in name else BASE) + "?shot=1&" + query)
                page.wait_for_function("window.__lab && window.__lab.ready === true", timeout=180000)
                st = page.evaluate("window.__lab.stats")
                dest = os.path.join(TMP if name.startswith(("day-", "pop-")) else OUT, name)
                page.screenshot(path=dest)
                if "models" in st:
                    stats[name] = st["models"]
                    print("saved", name, json.dumps(st["models"]))
                    continue
                stats[name] = {"draws": st["draws"], "triangles": st["triangles"], "crops": st["crops"], "soil": st["soil"]}
                print("saved", name, "draws", st["draws"], "tris", st["triangles"], "crop draws", st["crops"]["draws"], "soil draws", st["soil"]["draws"])
                stats["_budget"] = {"trisPerKeyframe": st["tris"], "submittedPerInstance": st["submitted"]}
            browser.close()
            for line in logs:
                if "error" in line.lower() or "warn" in line.lower():
                    print(line)
    finally:
        os.killpg(server.pid, signal.SIGTERM)  # npx spawns vite as a child: stop the whole group
    if not only or any(n.startswith("day-") for n in only):
        strip([os.path.join(TMP, "day-%04d.png" % m) for m, _ in DAY], [l for _, l in DAY], os.path.join(OUT, "s5-daycycle-strip.png"),
              crop=None, cols=3, scale=0.5)
    if not only or any(n.startswith("pop-") for n in only):
        strip([os.path.join(TMP, "pop-%03d.png" % int(p * 1000)) for p in POP], ["%d ms" % round(p * 1000) for p in POP],
              os.path.join(OUT, "s5-harvest-pop-strip.png"), crop=(560, 60, 800, 380), cols=8, scale=1.0)
    path = os.path.join(OUT, "s5-stats.json")
    merged = json.load(open(path)) if os.path.exists(path) else {}
    merged.update(stats)
    with open(path, "w") as f:
        json.dump(merged, f, indent=1)
    print(json.dumps(merged.get("_budget"), indent=1))


if __name__ == "__main__":
    main()
