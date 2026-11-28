#!/usr/bin/env python3
"""0.2 walking-skeleton smoke + capture (S3). Run with: python3 -I tools/s3_capture.py [--skip-build] [--bench]

Builds the site bundle (`npm run build:site`, test mode = what Vercel deploys), serves dist/ locally, drives
/usr/bin/google-chrome (software GL: SwiftShader) through Playwright and writes into docs/reference/s3/:
  - smoke-<viewport>.json: scripted tap-to-move, tap-to-till, hold-and-drag till (touch), WASD walk + E till
    (desktop), pinch zoom, double-fire check, console errors
  - <viewport>-*.png screenshots (844x390 and 390x844 touch, DPR 3; 1280x720 desktop)
  - player-px.json: the player's on-screen height in CSS px per zoom step (frame diff with/without the player)
  - bench-<viewport>.json with --bench (20 s scripted path; draws/tris incl. the worst frames)
Every timing here is SwiftShader on a cloud box: draws, triangles and layout are valid, frame times are not phone
numbers. The sim runs slower than real time when frames are slow (frame delta clamped at 100 ms, max 5 steps),
so waits poll the sim state instead of sleeping fixed times.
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
OUT = ROOT / "docs" / "reference" / "s3"
PORT = 4190
BASE = f"http://127.0.0.1:{PORT}/index.html"
CHROME = "/usr/bin/google-chrome"
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
W = 80  # map width (tile index = z * W + x)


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
    pg.wait_for_timeout(800)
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


def touch_smoke(browser, w, h, name):
    r = {"viewport": [w, h], "touch": True, "dpr": 3, "checks": {}}
    ctx, pg, logs = open_page(browser, w, h, True, 3)
    r["zoomIndexDefault"] = pg.evaluate("window.__isla.zoomIndex()")
    s0 = state(pg)
    pg.screenshot(path=str(OUT / f"{name}-start.png"))
    # 1. Tap-to-move: a grass tile north of the farm (never an actionable tile), exactly one Command per tap.
    goal = (32, 32)
    assert pg.evaluate(f"window.__isla.verbAt({goal[1] * W + goal[0]})") is None
    sent0 = pg.evaluate("window.__isla.sent()")
    p = screen(pg, *goal)
    pg.touchscreen.tap(p["x"], p["y"])
    pg.wait_for_timeout(500)
    sent1 = pg.evaluate("window.__isla.sent()")
    s1 = wait_idle(pg)
    r["checks"]["tapToMove"] = {"from": [s0["x"], s0["z"]], "goal": goal, "end": [s1["x"], s1["z"]], "tile": [s1["tile"] % W, s1["tile"] // W],
                                "ok": s1["tile"] == goal[1] * W + goal[0]}
    r["checks"]["oneCommandPerTap"] = {"sent": sent1 - sent0, "ok": sent1 - sent0 == 1}
    pg.screenshot(path=str(OUT / f"{name}-after-tap-move.png"))
    # 2. Tap a farm tile: walk next to it, then till.
    t = till_targets(pg, 1, (s1["tile"] % W, s1["tile"] // W))[0]
    p = screen(pg, *t)
    pg.touchscreen.tap(p["x"], p["y"])
    s2 = wait_idle(pg)
    r["checks"]["tapToTill"] = {"tile": t, "tilled": tilled(pg, *t), "playerTile": [s2["tile"] % W, s2["tile"] // W], "ok": tilled(pg, *t)}
    # 3. Press on a farm tile and drag across the row (hold-to-repeat paints the row). Raw CDP touch events.
    row = [c for c in till_targets(pg, 40, t) if c[1] == t[1] + 2][:4] or till_targets(pg, 3, t)
    row.sort()
    pg.wait_for_timeout(2000)  # let the camera settle before reading screen positions (it holds while painting)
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
    r["checks"]["holdDragTill"] = {"row": row, "tilled": [tilled(pg, *c) for c in row], "ok": all(tilled(pg, *c) for c in row)}
    pg.screenshot(path=str(OUT / f"{name}-after-till.png"))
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
    pg.screenshot(path=str(OUT / f"{name}-after-pinch.png"))
    r["consoleErrors"] = errors(logs)
    ctx.close()
    return r


def desktop_smoke(browser):
    r = {"viewport": [1280, 720], "touch": False, "checks": {}}
    ctx, pg, logs = open_page(browser, 1280, 720, False, 1)
    s0 = state(pg)
    # 1. WASD: hold W (screen-up = north-west) for a while, then D.
    pg.keyboard.down("w")
    pg.wait_for_timeout(2500)
    pg.keyboard.up("w")
    s1 = wait_idle(pg)
    pg.keyboard.down("d")
    pg.wait_for_timeout(1500)
    pg.keyboard.up("d")
    s2 = wait_idle(pg)
    r["checks"]["wasdWalk"] = {"start": [s0["x"], s0["z"]], "afterW": [s1["x"], s1["z"]], "afterD": [s2["x"], s2["z"]],
                               "ok": (s1["x"] < s0["x"] and s1["z"] < s0["z"]) and (s2["x"] > s1["x"] and s2["z"] < s1["z"])}
    pg.screenshot(path=str(OUT / "desktop-1280x720-after-wasd.png"))
    # 2. Click a farm tile: walk + till; then E on the auto-target (face a fresh tile first).
    t = till_targets(pg, 1, (int(s2["x"]), int(s2["z"])))[0]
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
    pg.screenshot(path=str(OUT / "desktop-1280x720-after-till.png"))
    r["buildTag"] = pg.evaluate("document.querySelector('[data-build-tag]')?.textContent ?? null")
    r["consoleErrors"] = errors(logs)
    ctx.close()
    return r


def grab(pg):
    return np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert("RGB")).astype(int)


def player_px(browser):
    """Frame diff with and without the player on an open farm tile, occlusion off, DPR 3."""
    out = {}
    tx, tz = 35, 36
    for w, h in [(390, 844), (844, 390)]:
        for zoom in ["default", "0", "1", "2"]:
            hz = "" if zoom == "default" else f"&zoom={zoom}"
            ctx, pg, _ = open_page(browser, w, h, True, 3, f"nohud=1&occ=off&x={tx}&z={tz}{hz}")
            pg.wait_for_timeout(1200)
            zi = pg.evaluate("window.__isla.zoomIndex()")
            a = grab(pg)
            pg.evaluate("window.__isla.playerVisible(false)")
            pg.wait_for_timeout(300)
            c = grab(pg)
            p = screen(pg, tx, tz)
            cx, cy = int(p["x"] * 3), int(p["y"] * 3)
            y0, y1, x0, x1 = max(0, cy - 330), min(a.shape[0], cy + 150), max(0, cx - 220), min(a.shape[1], cx + 220)
            ys, xs = np.nonzero(np.abs(a[y0:y1, x0:x1] - c[y0:y1, x0:x1]).max(axis=2) > 24)
            out[f"{w}x{h} {zoom}"] = {"zoomIndex": zi, "heightCssPx": round(float(ys.max() - ys.min() + 1) / 3, 1) if len(ys) else 0,
                                      "widthCssPx": round(float(xs.max() - xs.min() + 1) / 3, 1) if len(xs) else 0}
            print("player-px", f"{w}x{h}", zoom, out[f"{w}x{h} {zoom}"], flush=True)
            ctx.close()
    return out


def bench(browser):
    out = {}
    for name, (w, h), touch, dpr in [("phone-844x390", (844, 390), True, 1.5), ("phone-390x844", (390, 844), True, 1.5), ("desktop-1280x720", (1280, 720), False, 1)]:
        ctx, pg, _ = open_page(browser, w, h, touch, dpr)
        res = pg.evaluate("window.__isla.bench(20)")
        out[name] = res
        print("bench", name, json.dumps(res["steady"]), "refit", json.dumps(res["shadowRefitFrame"]), flush=True)
        (OUT / f"bench-{name}.json").write_text(json.dumps(res, indent=1))
        ctx.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--bench", action="store_true")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if not a.skip_build:
        subprocess.run(["npm", "run", "build:site"], cwd=ROOT, check=True)
    srv = serve()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROME, args=GL_ARGS)
            for (w, h) in [(844, 390), (390, 844)]:
                name = f"phone-{w}x{h}"
                r = touch_smoke(b, w, h, name)
                (OUT / f"smoke-{name}.json").write_text(json.dumps(r, indent=1))
                print("smoke", name, {k: v["ok"] for k, v in r["checks"].items()}, "errors", len(r["consoleErrors"]), flush=True)
            r = desktop_smoke(b)
            (OUT / "smoke-desktop-1280x720.json").write_text(json.dumps(r, indent=1))
            print("smoke desktop", {k: v["ok"] for k, v in r["checks"].items()}, "tag", r["buildTag"], "errors", len(r["consoleErrors"]), flush=True)
            (OUT / "player-px.json").write_text(json.dumps(player_px(b), indent=1))
            if a.bench:
                bench(b)
            b.close()
    finally:
        srv.terminate()


if __name__ == "__main__":
    main()
