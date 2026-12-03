#!/usr/bin/env python3
"""0.3 round A smoke (farming loop + save v1). Run with:
    python3 -I tools/s5_capture.py [--skip-build] [--only phone-390x844,desktop-1280x720] [--art placeholder]

Builds the site bundle into bench-out/s5-dist (its own folder, so a parallel build into dist/ cannot race it), serves
it locally and drives /usr/bin/google-chrome (software GL: SwiftShader) through Playwright with real input: taps
(touch) or clicks (mouse) on tiles, the debug HUD buttons and sheets. For each viewport, in a fresh profile:
  start → till + plant a 3x3 plot (tap = till + plant; desktop paints one row with a mouse hold-drag) → water →
  dusk still → Bed → sleep sheet → wake card (Day 2) → water → sleep → Day 3 ("ready") → harvest 9 → Sell box
  (put all in) → sleep → wake card says the box paid → Stall: buy 9 seeds → reload (state restored from IndexedDB)
  → export/import round trip → Save… → Export (a real .islasave download, parsed)
Writes docs/reference/s5-farm/<viewport>-NN-<step>.png and smoke-<viewport>.json (every check, the sim state at
each step, console errors). SwiftShader frame times are not phone numbers; this checks behaviour and layout.
"""
import argparse
import json
import pathlib
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "reference" / "s5-farm"
DIST = ROOT / "bench-out" / "s5-dist"
PORT = 4195
BASE = f"http://127.0.0.1:{PORT}/index.html"
CHROME = "/usr/bin/google-chrome"
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
W = 80
VIEWPORTS = [("phone-390x844", 390, 844, True, 3), ("desktop-1280x720", 1280, 720, False, 1)]
PLOT = [(x, z) for z in (34, 35, 36) for x in (28, 29, 30)]  # the pre-cleared 3x3 bed (P) at the field's top


def build():
    subprocess.run(["npx", "tsc", "--noEmit"], cwd=ROOT, check=True)
    subprocess.run(["npx", "vite", "build", "--mode", "test", "--outDir", str(DIST), "--emptyOutDir", "--logLevel", "warn"], cwd=ROOT, check=True)


def serve():
    srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", str(DIST)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        try:
            urllib.request.urlopen(BASE, timeout=1)
            return srv
        except Exception:
            time.sleep(0.2)
    srv.terminate()
    raise RuntimeError("static server did not start")


class Run:
    def __init__(self, pg, name, touch, logs):
        self.pg, self.name, self.touch, self.logs = pg, name, touch, logs
        self.n = 0
        self.checks = []
        self.steps = []

    def farm(self):
        return self.pg.evaluate("window.__isla.farm()")

    def state(self):
        return self.pg.evaluate("window.__isla.state()")

    def shot(self, label):
        self.n += 1
        path = OUT / f"{self.name}-{self.n:02d}-{label}.png"
        self.pg.screenshot(path=str(path))
        f = self.farm()
        self.steps.append({"step": label, "png": path.name, "label": f["label"], "coins": f["coins"], "bag": f["bag"],
                           "crops": len(f["crops"]), "sheet": f["sheet"], "save": f["saveStatus"]})

    def check(self, what, ok, detail=None):
        self.checks.append({"check": what, "ok": bool(ok), "detail": detail})
        print(f"  [{'ok' if ok else 'FAIL'}] {what}" + (f" ({detail})" if detail is not None and not ok else ""))

    def wait_idle(self, timeout_s=90):
        t0 = time.time()
        self.pg.wait_for_timeout(250)
        while time.time() - t0 < timeout_s:
            s = self.state()
            if s["idle"] and s["action"] is None and s["jobs"] == 0:
                return s
            self.pg.wait_for_timeout(200)
        raise RuntimeError(f"not idle after {timeout_s}s: {self.state()}")

    def wait_sheet(self, kind, timeout_s=90):
        t0 = time.time()
        while time.time() - t0 < timeout_s:
            if self.farm()["sheet"] == kind:
                return True
            self.pg.wait_for_timeout(200)
        return False

    def tap_tile(self, x, z):
        p = self.pg.evaluate(f"window.__isla.tileToScreen({x}, {z})")
        if self.touch:
            self.pg.touchscreen.tap(p["x"], p["y"])
        else:
            self.pg.mouse.click(p["x"], p["y"])

    def act_tiles(self, tiles):
        for (x, z) in tiles:
            self.tap_tile(x, z)
            self.wait_idle()

    def drag_row(self, tiles):
        """Desktop hold-to-repeat: press on the first tile, drag across the row, release."""
        pts = [self.pg.evaluate(f"window.__isla.tileToScreen({x}, {z})") for (x, z) in tiles]
        m = self.pg.mouse
        m.move(pts[0]["x"], pts[0]["y"])
        m.down()
        self.pg.wait_for_timeout(450)
        for p in pts[1:]:
            m.move(p["x"], p["y"], steps=6)
            self.pg.wait_for_timeout(120)
        m.up()
        self.wait_idle()

    def button(self, selector):
        self.pg.click(selector)

    def sheet_button(self, text):
        self.pg.locator("[data-sheet] button", has_text=text).first.click()

    def sleep_via_bed(self, label):
        self.button('[data-go="bed"]')
        self.check("Bed button walks to the cottage and opens the sleep sheet", self.wait_sheet("bed"))
        self.shot(f"sleep-sheet-{label}")
        m0 = self.farm()["minute"]
        self.pg.wait_for_timeout(1500)
        self.check("clock is held while the sheet is open", self.farm()["minute"] == m0, {"before": m0, "after": self.farm()["minute"]})
        self.sheet_button("Sleep")
        self.check("wake card opens at dawn", self.wait_sheet("wake", 20))
        self.pg.wait_for_timeout(600)
        self.shot(f"wake-{label}")
        f = self.farm()
        self.sheet_button("Good morning")
        self.pg.wait_for_timeout(300)
        return f


def run_viewport(browser, name, w, h, touch, dpr, art):
    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch, device_scale_factor=dpr, accept_downloads=True)
    pg = ctx.new_page()
    logs = []
    pg.on("console", lambda m: logs.append({"type": m.type, "text": m.text}))
    pg.on("pageerror", lambda e: logs.append({"type": "pageerror", "text": str(e)}))
    url = BASE + (f"#art={art}" if art else "")
    pg.goto(url)
    pg.wait_for_function('document.body.dataset.islaReady === "1"', timeout=120000)
    pg.wait_for_timeout(1500)
    r = Run(pg, name, touch, logs)
    print(f"== {name}")
    f0 = r.farm()
    r.check("new game: Day 1 at 15:00, 50 coins, 9 Turnip seeds", f0["day"] == 1 and 900 <= f0["minute"] < 920 and f0["coins"] == 50
            and f0["bag"] == [{"id": "seed.turnip", "qty": 9}], f0)
    r.shot("start")

    # Till + plant the 3x3 plot. Desktop: one row by a mouse hold-drag (hold-to-repeat), the rest by clicks.
    if touch:
        r.act_tiles(PLOT)
    else:
        r.drag_row(PLOT[:3])
        r.act_tiles(PLOT[3:])
    f = r.farm()
    r.check("tap = till + plant: 9 Turnips planted, 0 seeds left", len(f["crops"]) == 9 and all(c["crop"] == "turnip" for c in f["crops"]) and f["bag"] == [], f)
    r.shot("planted")
    r.act_tiles(PLOT)  # water
    r.shot("watered")
    # A dusk still of the watered plot (dev/test hook: set the clock), then back to the loop.
    pg.evaluate("window.__isla.dispatch({t:'dbg', op:'setMinute', minute: 1230})")
    pg.wait_for_timeout(1200)
    r.shot("dusk")

    f = r.sleep_via_bed("day2")
    r.check("Day 2 at 06:00, 9 sprouts", f["day"] == 2 and f["minute"] == 360 and all(c["stage"] == 1 for c in f["crops"]), f["crops"][:2])
    r.act_tiles(PLOT)  # water again
    f = r.sleep_via_bed("day3")
    r.check("Day 3: all 9 Turnips ripe", f["day"] == 3 and all(c["stage"] == 2 for c in f["crops"]) and len(f["crops"]) == 9)
    r.shot("ripe")
    r.act_tiles(PLOT)  # harvest
    f = r.farm()
    r.check("harvest: 9 Turnips in the bag, plot back to tilled soil", f["bag"] == [{"id": "crop.turnip", "qty": 9}] and f["crops"] == [], f["bag"])
    r.check("Almanac: first harvest on day 3", any(e["type"] == "firstHarvest" and e["day"] == 3 for e in f["almanac"]), f["almanac"])
    r.shot("harvested")

    # Sell: put everything in the sell box (pays at dawn), then sleep and buy seeds with the payout.
    r.button('[data-go="sellBox"]')
    r.check("Sell box button walks to the beach crate and opens its sheet", r.wait_sheet("sellBox"))
    r.sheet_button("Put in 9 Turnip")
    pg.wait_for_timeout(300)
    r.shot("sellbox-sheet")
    f = r.farm()
    r.check("sell box holds 9 Turnips, coins unchanged until dawn", f["sellBox"] == [{"id": "crop.turnip", "qty": 9}] and f["coins"] == 50, f)
    r.sheet_button("Done")
    f = r.sleep_via_bed("day4")
    r.check("dawn payout: 9 x 25 = 225 coins", f["coins"] == 275 and f["sellBox"] == [], f["coins"])
    r.check("Almanac: first sale", any(e["type"] == "firstSale" for e in f["almanac"]), f["almanac"])
    r.button('[data-go="stall"]')
    r.check("Stall button walks to Wyn's shop and opens the stall sheet", r.wait_sheet("stall"))
    r.sheet_button("Buy 9 Turnip seeds")
    pg.wait_for_timeout(300)
    r.shot("stall-sheet")
    f = r.farm()
    r.check("bought 9 seeds for 90", f["coins"] == 185 and {"id": "seed.turnip", "qty": 9} in f["bag"], f)
    r.sheet_button("Done")

    # Reload: the canonical save (written on waking) plus the suspend snapshot restore the run.
    pg.evaluate("window.__isla.saveNow()")
    before = r.farm()
    pg.reload()
    pg.wait_for_function('document.body.dataset.islaReady === "1"', timeout=120000)
    pg.wait_for_timeout(1200)
    after = r.farm()
    same = all(before[k] == after[k] for k in ("day", "coins", "bag", "sellBox", "crops", "almanac", "selected"))
    r.check("reload restores day, coins, bag, crops and the Almanac (IndexedDB)", same and after["store"] == "idb",
            {k: (before[k], after[k]) for k in ("day", "coins", "store") })
    r.shot("after-reload")

    # Export → import in the page: identical state.
    # One synchronous evaluate, so no frame (and no sim step) runs between the export, the import and the re-export.
    rt = pg.evaluate("() => { const i = window.__isla; const a = i.exportSave(); const err = i.loadSave(a); return { a, err, b: i.exportSave() }; }")
    exported = rt["a"]
    a, b = json.loads(rt["a"]), json.loads(rt["b"])
    for d in (a, b):
        d.pop("savedAt", None)
    diff = [k for k in a if a.get(k) != b.get(k)]
    r.check("export → import → identical save (Almanac included)", rt["err"] is None and a == b, {"err": rt["err"], "diff": diff})
    r.check("a newer-schema save is refused", "newer build" in (pg.evaluate("(j) => window.__isla.parseOnly(j)", exported.replace('"schema":1', '"schema":99')) or ""))
    # The real download path.
    r.button('[data-go="save"]')
    with pg.expect_download() as dl:
        r.sheet_button("Export save file")
    d = dl.value
    path = OUT / f"{name}-export.islasave"
    d.save_as(str(path))
    data = json.loads(path.read_text())
    r.check("Export downloads a plain-JSON .islasave (schema 1, Almanac inside)", d.suggested_filename.endswith(".islasave") and data["schema"] == 1
            and data["format"] == "isla-save" and len(data["almanac"]) >= 4, d.suggested_filename)
    r.shot("save-sheet")
    r.sheet_button("Done")

    errors = [l for l in logs if l["type"] in ("error", "pageerror")]
    r.check("no console errors", not errors, errors[:5])
    impl = r.farm()["impl"]
    result = {"viewport": name, "size": [w, h], "touch": touch, "dpr": dpr, "art": art or "default", "renderers": impl,
              "checks": r.checks, "steps": r.steps, "consoleErrors": errors,
              "passed": sum(c["ok"] for c in r.checks), "failed": sum(not c["ok"] for c in r.checks)}
    (OUT / f"smoke-{name}.json").write_text(json.dumps(result, indent=1))
    ctx.close()
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-build", action="store_true")
    ap.add_argument("--only", default="")
    ap.add_argument("--art", default="")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if not a.skip_build:
        build()
    srv = serve()
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=CHROME, args=GL_ARGS)
            for (name, w, h, touch, dpr) in VIEWPORTS:
                if a.only and name not in a.only.split(","):
                    continue
                results.append(run_viewport(browser, name, w, h, touch, dpr, a.art))
            browser.close()
    finally:
        srv.terminate()
    total_fail = sum(r["failed"] for r in results)
    print(json.dumps([{k: r[k] for k in ("viewport", "passed", "failed", "renderers")} for r in results], indent=1))
    sys.exit(1 if total_fail else 0)


if __name__ == "__main__":
    main()
