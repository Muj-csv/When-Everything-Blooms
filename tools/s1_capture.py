#!/usr/bin/env python3
"""S1 headless capture (ARCHITECTURE §22). Run with: python3 -I tools/s1_capture.py [--skip-build] [--bench-seconds N]

Builds the test-mode bundle, serves it with `vite preview`, drives /usr/bin/google-chrome (software GL:
SwiftShader) through Playwright, and writes into docs/reference/s1/:
  - fov20/22/25/30-pitch40.png, pitch35-fov22.png, held-edge.png, release-mid.png, release-end.png, portrait-fov22.png
  - taptest-*.json, bench-desktop-swiftshader.json, release-check.json, bundle-size.json, console.json
The default build draws the real pack models (D-037); the greybox originals are kept as *-grey.png / *-grey.json.
Every number here is "desktop-swiftshader, not representative" of a phone. --no-typecheck skips tsc (use only
while another agent's files are mid-edit; say so in the report).
"""
import argparse
import gzip
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "reference" / "s1"
PORT = 4173
BASE = f"http://127.0.0.1:{PORT}/"
LABEL = "desktop-swiftshader-not-representative"
CHROME = "/usr/bin/google-chrome"
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def sh(cmd):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=ROOT, check=True)


def wait_http(url, timeout=30):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            urllib.request.urlopen(url, timeout=2)
            return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError("preview server did not start")


def bundle_size():
    """Gzip (-9, per file, maps excluded) of what index.html loads, from the Vite manifest. character.html (S2) is excluded."""
    dist = ROOT / "dist"
    man = json.loads((dist / ".vite" / "manifest.json").read_text())

    def gz(f):
        raw = (dist / f).read_bytes()
        return len(raw), len(gzip.compress(raw, 9))

    def closure(key, seen):
        if key in seen:
            return
        seen.add(key)
        for k in man[key].get("imports", []):
            closure(k, seen)

    def size(keys):
        files = sorted({man[k]["file"] for k in keys})
        rows = [{"file": f, "bytes": gz(f)[0], "gzBytes": gz(f)[1]} for f in files]
        return {"files": rows, "gzBytes": sum(r["gzBytes"] for r in rows)}

    entry = set()
    closure("index.html", entry)
    game = set(entry)
    closure("src/render/s1App.ts", game)   # imported on boot, so part of first load
    debug = set()
    for k in ("src/debug/bench.ts", "src/debug/taptest.ts"):
        closure(k, debug)
    html_gz = len(gzip.compress((dist / "index.html").read_bytes(), 9))
    first = size(game)
    # Pack bundles, manifest and Draco decoder: all fetched at boot in the default (pack) mode.
    am = json.loads((dist / "assets" / "manifest.json").read_text())
    asset_files = ["assets/manifest.json"] + [p["bundle"] for p in am["packs"].values()] + ["draco/draco_wasm_wrapper.js", "draco/draco_decoder.wasm"]
    assets = [{"file": f, "bytes": gz(f)[0], "gzBytes": gz(f)[1]} for f in asset_files]
    assets_gz = sum(a["gzBytes"] for a in assets)
    return {"kind": "isla-bundle", "dist": "dist/ (vite build --manifest, production mode)",
            "firstLoad": {"gzBytes": first["gzBytes"] + html_gz + assets_gz, "jsGzBytes": first["gzBytes"], "indexHtmlGz": html_gz,
                          "assetsGzBytes": assets_gz, "files": first["files"], "assets": assets},
            "lazyDebugOnly": size(debug - game),
            "budget": "JS <= 450 KB gz, first download <= 5 MB gz (ARCHITECTURE §17)",
            "note": "gzip -9 per file via Python. character.html (S2 lab page) is not counted. Assets = pack bundles + manifest + Draco decoder (default pack mode)."}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--bench-seconds", type=int, default=20)
    ap.add_argument("--no-typecheck", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if not args.skip_build:
        if not args.no_typecheck:
            sh(["npm", "run", "typecheck"])
        sh(["npx", "vite", "build", "--manifest"])
        sh(["npm", "run", "s1:build"])
    (OUT / "bundle-size.json").write_text(json.dumps(bundle_size(), indent=2))

    # Plain static server for the built test bundle (vite preview refuses to start while another agent's preview
    # of this project holds Vite's process lock).
    server = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", str(ROOT / "bench-out" / "dist")],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    console = []
    try:
        wait_http(BASE)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=GL_ARGS)

            def page_for(w, h, touch=True, dpr=2):
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=touch, has_touch=touch)
                pg = ctx.new_page()
                pg.on("console", lambda m: console.append({"type": m.type, "text": m.text[:2000]}))
                pg.on("pageerror", lambda e: console.append({"type": "pageerror", "text": str(e)}))
                return ctx, pg

            def open_(pg, query):
                pg.goto(BASE + "?" + query, wait_until="load")
                pg.wait_for_function("document.body.dataset.islaReady === '1'", timeout=180_000)
                pg.wait_for_timeout(1500)

            def settle(pg, ms=1200):
                pg.wait_for_timeout(ms)

            # Phone-landscape viewport (844×390 CSS px, DPR 2 → capped to 1.5), touch → phone zoom steps 9/12/16, step 12.
            ctx, pg = page_for(844, 390)
            base = f"nohud=1&fx=0&label={LABEL}"
            shots = {}
            for fov in (20, 22, 25, 30):
                open_(pg, f"{base}&fov={fov}&pitch=40&x=43&z=31")
                settle(pg)
                name = f"fov{fov}-pitch40.png"
                pg.screenshot(path=str(OUT / name))
                shots[name] = pg.evaluate("window.__isla.stats()")
            # Close shot with the v2 characters (D-038): nearest zoom step, the green with Wyn, Fen and the player.
            open_(pg, f"{base}&fov=22&pitch=40&x=45&z=39&zoom=0")
            settle(pg)
            pg.screenshot(path=str(OUT / "characters-close.png"))
            # D-021 ring on top: a tile hidden behind Wyn's shop, seen through the dithered roof.
            open_(pg, f"{base}&fov=22&pitch=40&x=43&z=31")
            pg.evaluate("window.__isla.ring(44, 33)")
            settle(pg, 600)
            pg.screenshot(path=str(OUT / "occlusion-ring.png"))
            # Jar fx: 5x5 tint on the farm + the pooled emitter; start/expire CPU from the fx layer.
            open_(pg, f"{base}&fov=22&pitch=40&x=31&z=38")
            fx_start = pg.evaluate("window.__isla.fx('start')")
            settle(pg, 1500)
            pg.screenshot(path=str(OUT / "jar-fx.png"))
            fx_expire = pg.evaluate("window.__isla.fx('expire')")
            (OUT / "jar-fx.json").write_text(json.dumps({"kind": "isla-jar-fx", "label": LABEL, "start": fx_start, "expire": fx_expire,
                                                         "note": "ms = CPU time of the start/expire call (fx texture write + emitter reset)"}, indent=2))
            open_(pg, f"{base}&fov=22&pitch=35&x=43&z=31")
            settle(pg)
            pg.screenshot(path=str(OUT / "pitch35-fov22.png"))
            # Held edge (rime-line, WORLD §5.3: hedge x 48-53 at z 26-27, pocket x 52-55 z 24-27) and the release tween.
            open_(pg, f"{base}&fov=22&pitch=40&x=51&z=30")
            settle(pg)
            pg.screenshot(path=str(OUT / "held-edge.png"))
            before = pg.evaluate("window.__isla.stats().chunkBuilds")
            pg.evaluate("window.__isla.releaseSeek(1100)")
            pg.evaluate("window.__isla.renderOnce()")
            settle(pg, 200)
            pg.evaluate("window.__isla.releaseSeek(1100)")
            pg.evaluate("window.__isla.renderOnce()")
            pg.screenshot(path=str(OUT / "release-mid.png"))
            pg.evaluate("window.__isla.releaseSeek(4000)")
            settle(pg, 400)
            pg.screenshot(path=str(OUT / "release-end.png"))
            after = pg.evaluate("window.__isla.stats().chunkBuilds")
            (OUT / "release-check.json").write_text(json.dumps({
                "kind": "isla-release-check", "label": LABEL, "chunkBuildsBefore": before, "chunkBuildsAfter": after,
                "rebuiltDuringRelease": after != before, "note": "release tween writes uniforms only (render/seasons.ts)"}, indent=2))

            # Tap tests: fov 22 at pitch 40 and 35, plus fov 20/25/30 at pitch 40 (D4 per-FOV mis-pick counts).
            taps = {}
            for fov, pitch in ((22, 40), (22, 35), (20, 40), (25, 40), (30, 40)):
                open_(pg, f"{base}&fov={fov}&pitch={pitch}")
                r = pg.evaluate("window.__isla.taptest()")
                (OUT / f"taptest-fov{fov}-pitch{pitch}.json").write_text(json.dumps(r, indent=2))
                taps[f"fov{fov}-pitch{pitch}"] = {k: r[k] for k in ("taps", "misPicks", "hidden", "byKind", "topQuarter", "topEdgeTileRatio")}
            ctx.close()

            # Portrait reference (390×844): the vertical FOV is capped at 26° in portrait, so every FOV flag looks the same.
            ctx, pg = page_for(390, 844)
            open_(pg, f"{base}&fov=22&pitch=40&x=43&z=31")
            settle(pg)
            pg.screenshot(path=str(OUT / "portrait-fov22.png"))
            portrait = pg.evaluate("window.__isla.stats()")
            ctx.close()

            # Bench: same phone-landscape viewport, jar fx timer on, default camera.
            ctx, pg = page_for(844, 390)
            open_(pg, f"label={LABEL}&fov=22&pitch=40&nohud=1")
            bench = pg.evaluate(f"window.__isla.bench({args.bench_seconds})")
            (OUT / "bench-desktop-swiftshader.json").write_text(json.dumps(bench, indent=2))
            pg.screenshot(path=str(OUT / "bench-overlay.png"))
            ctx.close()
            # Desktop viewport (1280×720, mouse, DPR 1): desktop zoom steps 14/20/28, step 20 shows more of the island.
            ctx, pg = page_for(1280, 720, touch=False, dpr=1)
            open_(pg, f"label={LABEL}-desktop-viewport&fov=22&pitch=40&nohud=1")
            bench2 = pg.evaluate(f"window.__isla.bench({args.bench_seconds})")
            (OUT / "bench-desktop-swiftshader-1280x720.json").write_text(json.dumps(bench2, indent=2))
            ctx.close()
            browser.close()
        (OUT / "taptest-summary.json").write_text(json.dumps({"label": LABEL, "runs": taps}, indent=2))
        (OUT / "screenshots.json").write_text(json.dumps({"label": LABEL, "viewport": "844x390 CSS px, touch, DPR 2 capped to 1.5",
                                                          "focus": "x=43 z=31 (hub, farm left, Keeping-hill terrace at the top)",
                                                          "stats": shots, "portrait": portrait}, indent=2, default=str))
    finally:
        server.terminate()
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()
        errs = [c for c in console if c["type"] in ("error", "pageerror", "warning")]
        (OUT / "console.json").write_text(json.dumps({"errorsAndWarnings": errs, "count": len(console)}, indent=2))
    print("wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
