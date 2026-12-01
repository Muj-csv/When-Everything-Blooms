#!/usr/bin/env python3
"""0.2.1 camera capture (D-041: Stardew-style top-down camera). Run with:
    python3 -I tools/s4_capture.py [--skip-build] [--bench] [--only stardew-k1,stardew-k08,iso]

Builds the site bundle (`npm run build:site`), serves dist/ locally, drives /usr/bin/google-chrome (software GL:
SwiftShader) through Playwright and writes into docs/reference/s4-camera/:
  - <variant>-<viewport>-{start,after-tap-move,after-till}.png for variants stardew-k1 (default), stardew-k08
    (#k=0.8) and iso (#cam=iso, the previous diorama rig), viewports 844x390 + 390x844 (touch, DPR 3) and 1280x720
  - smoke-<variant>-<viewport>.json: tap-to-move, one Command per tap, tap-to-till, hold-drag till, pinch without
    walking (touch); WASD along the screen axes, click till, hold E (desktop); console errors
  - player-px.json: player height/width in CSS px per viewport and zoom step (frame diff with/without the player)
  - taptest.json: 200-tap grid-pick vs rendered-mesh test per viewport and zoom step (mis-picks must be 0)
  - tiles visible per viewport and zoom step: `tilesVisible` in player-px-*.json, `camera` in smoke-*.json
  - bench-summary.json: worst-frame draws/tris, 0.2 iso (s3) vs iso vs top-down, assembled from the bench files (and s3 for 0.2)
  - bench-<variant>-<viewport>.json with --bench (20 s scripted path; draws/tris incl. the worst frames)
Every timing here is SwiftShader on a cloud box: draws, triangles and layout are valid, frame times are not phone
numbers.
"""
import argparse
import io
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "reference" / "s4-camera"
PORT = 4192
BASE = f"http://127.0.0.1:{PORT}/index.html"
CHROME = "/usr/bin/google-chrome"
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
W = 80  # map width (tile index = z * W + x)
VARIANTS = {"stardew-k1": "", "stardew-k08": "k=0.8", "iso": "cam=iso"}
VIEWPORTS = [("phone-844x390", 844, 390, True, 3), ("phone-390x844", 390, 844, True, 3), ("desktop-1280x720", 1280, 720, False, 1)]


def serve():
    srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", str(ROOT / "dist")],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        try:
            urllib.request.urlopen(BASE, timeout=1)
            return srv
        except Exception:
            time.sleep(0.2)
    srv.terminate()
    raise RuntimeError("static server did not start")


def open_page(browser, w, h, touch, dpr, hash_flags=""):
    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch, device_scale_factor=dpr)
    pg = ctx.new_page()
    logs = []
    pg.on("console", lambda m: logs.append({"type": m.type, "text": m.text}))
    pg.on("pageerror", lambda e: logs.append({"type": "pageerror", "text": str(e)}))
    pg.goto(BASE + ("#" + hash_flags if hash_flags else ""))
    pg.wait_for_function('document.body.dataset.islaReady === "1"', timeout=90000)
    pg.wait_for_timeout(1500)
    return ctx, pg, logs


def state(pg):
    return pg.evaluate("window.__isla.state()")


def wait_idle(pg, timeout_s=60):
    t0 = time.time()
    pg.wait_for_timeout(300)
    while time.time() - t0 < timeout_s:
        s = state(pg)
        if s["idle"]:
            return s
        pg.wait_for_timeout(250)
    raise RuntimeError(f"sim not idle after {timeout_s}s: {state(pg)}")


def screen(pg, x, z):
    return pg.evaluate(f"window.__isla.tileToScreen({x},{z})")


def on_screen(pg, x, z, w, h, margin=0.12):
    p = screen(pg, x, z)
    return margin * w < p["x"] < (1 - margin) * w and margin * h < p["y"] < (1 - margin) * h


def till_targets(pg, n, near):
    """n tillable farm tiles, nearest to `near` first."""
    out = []
    for z in range(34, 42):
        for x in range(26, 38):
            if pg.evaluate(f"window.__isla.verbAt({z * W + x})") == "till":
                out.append((x, z))
    out.sort(key=lambda t: (abs(t[0] - near[0]) + abs(t[1] - near[1]), t[1], t[0]))
    return out[:n]


def tilled(pg, x, z):
    return (pg.evaluate(f"window.__isla.tileFlags({z * W + x})") & 1) == 1


def errors(logs):
    return [l for l in logs if l["type"] in ("error", "pageerror")]


def walk_goal(pg, w, h):
    """A grass tile (no verb) visible on screen, a few tiles from the player."""
    for g in [(32, 32), (39, 39), (38, 36), (31, 33), (39, 42), (35, 43), (25, 37)]:
        if pg.evaluate(f"window.__isla.verbAt({g[1] * W + g[0]})") is None and on_screen(pg, *g, w, h):
            return g
    raise RuntimeError("no walk goal on screen")


def touch_smoke(browser, variant, flags, w, h, name):
    r = {"variant": variant, "viewport": [w, h], "touch": True, "dpr": 3, "checks": {}}
    ctx, pg, logs = open_page(browser, w, h, True, 3, flags)
    r["camera"] = pg.evaluate("window.__isla.camera()")
    s0 = state(pg)
    pg.screenshot(path=str(OUT / f"{variant}-{name}-start.png"))
    # 1. Tap-to-move: a grass tile on screen (never an actionable tile), exactly one Command per tap.
    goal = walk_goal(pg, w, h)
    sent0 = pg.evaluate("window.__isla.sent()")
    p = screen(pg, *goal)
    pg.touchscreen.tap(p["x"], p["y"])
    pg.wait_for_timeout(500)
    sent1 = pg.evaluate("window.__isla.sent()")
    s1 = wait_idle(pg)
    r["checks"]["tapToMove"] = {"from": [s0["x"], s0["z"]], "goal": goal, "end": [s1["x"], s1["z"]], "tile": [s1["tile"] % W, s1["tile"] // W],
                                "ok": s1["tile"] == goal[1] * W + goal[0]}
    r["checks"]["oneCommandPerTap"] = {"sent": sent1 - sent0, "ok": sent1 - sent0 == 1}
    pg.wait_for_timeout(1200)  # camera settles
    pg.screenshot(path=str(OUT / f"{variant}-{name}-after-tap-move.png"))
    # 2. Tap a farm tile on screen: walk next to it, then till.
    cands = [t for t in till_targets(pg, 40, (s1["tile"] % W, s1["tile"] // W)) if on_screen(pg, *t, w, h)]
    t = cands[0]
    p = screen(pg, *t)
    pg.touchscreen.tap(p["x"], p["y"])
    s2 = wait_idle(pg)
    r["checks"]["tapToTill"] = {"tile": t, "tilled": tilled(pg, *t), "playerTile": [s2["tile"] % W, s2["tile"] // W], "ok": tilled(pg, *t)}
    # 3. Press on a farm tile and drag across a row (hold-to-repeat paints the row). Raw CDP touch events.
    pg.wait_for_timeout(2000)  # let the camera settle before reading screen positions (it holds while painting)
    row = []
    for dz in (1, -1, 2, -2):
        row = sorted(c for c in till_targets(pg, 60, t) if c[1] == t[1] + dz and on_screen(pg, *c, w, h, 0.08))[:4]
        if len(row) >= 3:
            break
    cdp = ctx.new_cdp_session(pg)
    pts = [screen(pg, *c) for c in row]
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0]["x"], "y": pts[0]["y"], "id": 1}]})
    for a, b in zip(pts, pts[1:]):
        for k in range(1, 6):
            q = {"x": a["x"] + (b["x"] - a["x"]) * k / 5, "y": a["y"] + (b["y"] - a["y"]) * k / 5}
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{**q, "id": 1}]})
            pg.wait_for_timeout(40)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    wait_idle(pg, 90)
    r["checks"]["holdDragTill"] = {"row": row, "tilled": [tilled(pg, *c) for c in row], "ok": len(row) >= 3 and all(tilled(pg, *c) for c in row)}
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT / f"{variant}-{name}-after-till.png"))
    # 4. Pinch in (two fingers together): zoom steps out, no walk or act is sent.
    z0, sent0, st0 = pg.evaluate("window.__isla.zoomIndex()"), pg.evaluate("window.__isla.sent()"), state(pg)
    cx, cy = w / 2, h / 2
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": cx - 100, "y": cy, "id": 1}, {"x": cx + 100, "y": cy, "id": 2}]})
    for k in range(1, 9):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": cx - 100 + 8 * k, "y": cy, "id": 1}, {"x": cx + 100 - 8 * k, "y": cy, "id": 2}]})
        pg.wait_for_timeout(30)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    pg.wait_for_timeout(600)
    z1, sent1, st1 = pg.evaluate("window.__isla.zoomIndex()"), pg.evaluate("window.__isla.sent()"), state(pg)
    r["checks"]["pinchZoom"] = {"zoomIndex": [z0, z1], "commandsSent": sent1 - sent0, "moved": [st0["tile"], st1["tile"]],
                                "ok": z1 > z0 and sent1 == sent0 and st0["tile"] == st1["tile"]}
    r["consoleErrors"] = errors(logs)
    ctx.close()
    return r


def desktop_smoke(browser, variant, flags):
    r = {"variant": variant, "viewport": [1280, 720], "touch": False, "checks": {}}
    ctx, pg, logs = open_page(browser, 1280, 720, False, 1, flags)
    r["camera"] = pg.evaluate("window.__isla.camera()")
    pg.screenshot(path=str(OUT / f"{variant}-desktop-1280x720-start.png"))
    s0 = state(pg)
    # 1. WASD along the screen axes: W = up the screen, D = right.
    pg.keyboard.down("w")
    pg.wait_for_timeout(1500)
    pg.keyboard.up("w")
    s1 = wait_idle(pg)
    pg.keyboard.down("d")
    pg.wait_for_timeout(1500)
    pg.keyboard.up("d")
    s2 = wait_idle(pg)
    if variant == "iso":  # yaw 45: W = north-west, D = north-east
        ok = (s1["x"] < s0["x"] and s1["z"] < s0["z"]) and (s2["x"] > s1["x"] and s2["z"] < s1["z"])
    else:  # yaw 0: W = north only, D = east only
        ok = (s1["z"] < s0["z"] - 0.5 and abs(s1["x"] - s0["x"]) < 0.05) and (s2["x"] > s1["x"] + 0.5 and abs(s2["z"] - s1["z"]) < 0.05)
    r["checks"]["wasdWalk"] = {"start": [s0["x"], s0["z"]], "afterW": [s1["x"], s1["z"]], "afterD": [s2["x"], s2["z"]], "ok": ok}
    # 2. Click a grass tile: walk there (tap-move screenshot).
    goal = walk_goal(pg, 1280, 720)
    p = screen(pg, *goal)
    pg.mouse.click(p["x"], p["y"])
    s3 = wait_idle(pg)
    r["checks"]["clickMove"] = {"goal": goal, "tile": [s3["tile"] % W, s3["tile"] // W], "ok": s3["tile"] == goal[1] * W + goal[0]}
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT / f"{variant}-desktop-1280x720-after-tap-move.png"))
    # 3. Click a farm tile: walk + till; then E on the auto-target.
    t = [c for c in till_targets(pg, 40, (int(s3["x"]), int(s3["z"]))) if on_screen(pg, *c, 1280, 720)][0]
    p = screen(pg, *t)
    pg.mouse.click(p["x"], p["y"])
    wait_idle(pg)
    r["checks"]["clickTill"] = {"tile": t, "ok": tilled(pg, *t)}
    before = sum(tilled(pg, x, z) for x in range(26, 38) for z in range(34, 42))
    pg.keyboard.down("e")
    pg.wait_for_timeout(2500)
    pg.keyboard.up("e")
    wait_idle(pg)
    after = sum(tilled(pg, x, z) for x in range(26, 38) for z in range(34, 42))
    r["checks"]["holdE"] = {"tilledBefore": before, "tilledAfter": after, "ok": after > before}
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT / f"{variant}-desktop-1280x720-after-till.png"))
    r["buildTag"] = pg.evaluate("document.querySelector('[data-build-tag]')?.textContent ?? null")
    r["consoleErrors"] = errors(logs)
    ctx.close()
    return r


def grab(pg):
    return np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")).astype(int)


def player_px(browser, variant, flags):
    """Frame diff with and without the player on an open tile north of the farm, occlusion off, DPR 3 (DPR 1 desktop).
    Top-down rigs only: the window is sized in tiles from the camera's tiles-across-width."""
    out = {}
    tx, tz = 33, 31
    for name, w, h, touch, dpr in VIEWPORTS:
        for zoom in ["default", "0", "1", "2"]:
            hz = "" if zoom == "default" else f"&zoom={zoom}"
            ctx, pg, _ = open_page(browser, w, h, touch, dpr, f"{flags}&nohud=1&occ=off&x={tx}&z={tz}{hz}".lstrip("&"))
            pg.wait_for_timeout(800)
            cam = pg.evaluate("window.__isla.camera()")
            a = grab(pg)
            pg.evaluate("window.__isla.playerVisible(false)")
            pg.wait_for_timeout(300)
            c = grab(pg)
            pg.evaluate("window.__isla.playerVisible(true)")
            p = screen(pg, tx, tz)
            cx, cy = int(p["x"] * dpr), int(p["y"] * dpr)
            # Window: 1.5 tiles either side, 3 tiles up, 1 down (keeps animated NPCs out of the diff at wide zooms).
            t = w / cam["zoomVisibleTiles"] * dpr
            y0, y1, x0, x1 = max(0, int(cy - 3 * t)), min(a.shape[0], int(cy + t)), max(0, int(cx - 1.5 * t)), min(a.shape[1], int(cx + 1.5 * t))
            ys, xs = np.nonzero(np.abs(a[y0:y1, x0:x1] - c[y0:y1, x0:x1]).max(axis=2) > 24)
            key = f"{name} {zoom}"
            out[key] = {"zoomIndex": cam["zoomIndex"], "tilesVisible": round(cam["zoomVisibleTiles"], 2),
                        "heightCssPx": round(float(ys.max() - ys.min() + 1) / dpr, 1) if len(ys) else 0,
                        "widthCssPx": round(float(xs.max() - xs.min() + 1) / dpr, 1) if len(xs) else 0}
            print("player-px", variant, key, out[key], flush=True)
            ctx.close()
    return out


def taptest(browser, variant, flags):
    out = {}
    for name, w, h, touch, dpr in VIEWPORTS:
        for zoom in ["0", "1", "2"]:
            ctx, pg, logs = open_page(browser, w, h, touch, 1, f"{flags}&nohud=1&zoom={zoom}".lstrip("&"))
            res = pg.evaluate("window.__isla.taptest()")
            key = f"{name} zoom{zoom}"
            out[key] = {"taps": res["taps"], "misPicks": res["misPicks"], "hidden": res["hidden"], "offMap": res["offMap"], "byKind": res["byKind"],
                        "badSamples": [s for s in res["samples"] if s["grid"] != s["truth"]][:5], "errors": errors(logs)}
            print("taptest", variant, key, res["taps"], "mis", res["misPicks"], flush=True)
            ctx.close()
    return out


def bench(browser, variant, flags):
    out = {}
    for name, w, h, touch, _ in VIEWPORTS:
        ctx, pg, _ = open_page(browser, w, h, touch, 1.5 if touch else 1, flags)
        res = pg.evaluate("window.__isla.bench(20)")
        out[name] = {"steady": res["steady"], "worst": res["worstFrames"]["tris"][0], "worstCalls": res["worstFrames"]["calls"][0], "refit": res["shadowRefitFrame"]}
        print("bench", variant, name, json.dumps(out[name]), flush=True)
        (OUT / f"bench-{variant}-{name}.json").write_text(json.dumps(res, indent=1))
        ctx.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--bench", action="store_true")
    ap.add_argument("--only", default="stardew-k1,stardew-k08,iso")
    ap.add_argument("--parts", default="smoke,px,tap")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if not a.skip_build:
        subprocess.run(["npm", "run", "build:site"], cwd=ROOT, check=True)
    parts = a.parts.split(",")
    srv = serve()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROME, args=GL_ARGS)
            for variant in a.only.split(","):
                flags = VARIANTS[variant]
                if "smoke" in parts:
                    for name, w, h, touch, _ in VIEWPORTS:
                        r = touch_smoke(b, variant, flags, w, h, name) if touch else desktop_smoke(b, variant, flags)
                        (OUT / f"smoke-{variant}-{name}.json").write_text(json.dumps(r, indent=1))
                        print("smoke", variant, name, {k: v["ok"] for k, v in r["checks"].items()}, "errors", len(r["consoleErrors"]), flush=True)
                if "px" in parts and variant != "iso":
                    (OUT / f"player-px-{variant}.json").write_text(json.dumps(player_px(b, variant, flags), indent=1))
                if "tap" in parts and variant != "iso":
                    (OUT / f"taptest-{variant}.json").write_text(json.dumps(taptest(b, variant, flags), indent=1))
                if a.bench and variant != "stardew-k08":
                    bench(b, variant, flags)
            b.close()
    finally:
        srv.terminate()


if __name__ == "__main__":
    main()
