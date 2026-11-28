"""S2 screenshot capture. Run from the repo root:  python3 -I docs/reference/s2/capture_s2.py [--no-build]

Builds the app, serves it with `vite preview`, opens character.html in headless Chrome
(SwiftShader WebGL) and saves stills of each lab view at game camera zoom to docs/reference/s2/.
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT = os.path.join(ROOT, "docs", "reference", "s2")
PORT = 4179
DIST = "/tmp/isla-s2-dist"  # private build dir so captures never race another agent's dist/
W, H = 1280, 720

SHOTS = [
    # v3 (readability): the player on grass / tilled soil / snow / red roof / grey stone. nohalo = the v2 look.
    ("s2-read-z12.png", "view=read&zoom=12&t=0.6"),
    ("s2-read-nohalo-z12.png", "view=read&zoom=12&t=0.6&halo=0"),
    ("s2-read-ground-z12.png", "view=read&zoom=12&t=0.6&labels=0&noactor=1"),
    ("s2-read-z16.png", "view=read&zoom=16&t=0.6&labels=0"),
    ("s2-gait-z9.png", "view=gait&zoom=9&t=0&speed=3.5"),
    ("s2-read-walk-z12.png", "view=read&zoom=12&anim=walk&t=0.25&labels=0"),
    # (file, query). v1 stills are kept as *-v1.png.
    ("s2-lineup-z12.png", "view=lineup&zoom=12&t=0.6"),
    ("s2-lineup-noink-z12.png", "view=lineup&zoom=12&t=0.6&ink=0&labels=0"),
    ("s2-lineup-spring-z12.png", "view=lineup&zoom=12&t=0.6&grade=springHeld&labels=0"),
    ("s2-swing-strip-z9.png", "view=swing&zoom=9&t=0"),
    ("s2-letgo-strip-z9.png", "view=letgo&zoom=9&t=0"),
    ("s2-turn-player-z6.png", "view=turn&who=player&zoom=6&t=0.6"),
    ("s2-turn-corwin-z7.png", "view=turn&who=corwin&zoom=7&t=0.6"),
    ("s2-turn-wyn-z6.png", "view=turn&who=wyn&zoom=6&t=0.6"),
    ("s2-lineup-z16.png", "view=lineup&zoom=16&t=0.6&labels=0"),
    ("s2-lineup-walk-z12.png", "view=lineup&zoom=12&anim=walk&t=0.125&labels=0"),
    ("s2-expressions-z9.png", "view=expressions&zoom=9&t=0.6"),
    ("s2-expressions-z12.png", "view=expressions&zoom=12&t=0.6"),
    ("s2-postures-z12.png", "view=postures&zoom=12&t=0.6"),
    ("s2-actions-z12.png", "view=actions&zoom=12&t=0.6"),
    ("s2-moment-A-z9.png", "view=moment&moment=a&zoom=9&t=0.9"),
    ("s2-moment-B-z9.png", "view=moment&moment=b&zoom=9&t=0.9"),
    ("s2-moment-B-z12.png", "view=moment&moment=b&zoom=12&t=0.9&labels=0"),
    ("s2-moment-B-close-z6.png", "view=moment&moment=b&zoom=6&t=0.9&labels=0"),
    ("s2-closeup-expressions-z5.png", "view=expressions&zoom=5&t=0.6"),
]


def wait_http(url, timeout=30):
    end = time.time() + timeout
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # localhost: bypass any env proxy
    while time.time() < end:
        try:
            opener.open(url, timeout=2)
            return
        except Exception:
            time.sleep(0.3)
    raise RuntimeError("preview server did not start: " + url)


def main():
    if "--no-build" not in sys.argv:
        subprocess.run(["npx", "vite", "build", "--outDir", DIST, "--emptyOutDir"], cwd=ROOT, check=True,
                       stdout=subprocess.DEVNULL)
    server = subprocess.Popen(
        ["npx", "vite", "preview", "--outDir", DIST, "--port", str(PORT), "--strictPort", "--bypass-lock"],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        base = "http://localhost:%d/character.html" % PORT
        wait_http(base)
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-proxy-server"],
            )
            page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
            logs = []
            page.on("console", lambda m: logs.append(m.type + ": " + m.text))
            page.on("pageerror", lambda e: logs.append("pageerror: " + str(e)))
            stats = None
            only = [a for a in sys.argv[1:] if a.endswith(".png")]
            measures = {}
            for name, query in SHOTS:
                if only and name not in only:
                    continue
                page.goto(base + "?shot=1&" + query)
                page.wait_for_function("window.__lab && window.__lab.ready === true", timeout=60000)
                stats = page.evaluate("window.__lab.stats")
                page.screenshot(path=os.path.join(OUT, name))
                print("saved", name, "draws", stats["draws"], "tris", stats["triangles"])
                if stats.get("measure"):
                    measures[name] = stats["measure"]
            print("per character:", json.dumps(stats["perChar"], indent=1))
            for k, v in measures.items():
                print("contrast", k, json.dumps(v))
            with open(os.path.join(OUT, "s2-stats.json"), "w") as f:
                json.dump({"perChar": stats["perChar"], "bench8Ms": stats["bench8Ms"], "contrast": measures}, f, indent=1)
            if stats.get("gait"):
                print("gait", json.dumps(stats["gait"]))
            print("8-actor CPU ms/frame (SwiftShader host):", round(stats["bench8Ms"], 3))
            for line in logs:
                if "error" in line.lower() or "warn" in line.lower():
                    print(line)
            browser.close()
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
