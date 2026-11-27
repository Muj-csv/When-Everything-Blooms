# S1 report: render + performance path (Architect, 2026-11-27)
Spec: ARCHITECTURE §22. Everything measured here ran in headless Chrome with **SwiftShader software GL on a 2-core cloud box**. These are **desktop-swiftshader numbers, not representative of any phone**: frame times are meaningless; draw calls, triangles, programs, CPU and tap results are valid.

## What was built (`npm run s1:build && npm run s1:serve`, then `?fov= ?pitch= ?zoom=0-2 ?x=&z= ?occ=off|sil|both ?release=1 ?taptest=1 ?bench[=sec] ?label=`)
- **Terrain (kept):** 80×64 island transcribed from WORLD §5.2 + the §5.3 slice (`content/maps/island-s1.ts`), 3 land levels in 1 m steps plus the sea floor, cliff skirts with base darkening, 20 chunks of 16×16 (`src/world/chunkMesher.ts`, pure TS), sea plane. Region map has all 7 regions + the held-pocket value 7. Rime-line hedge at x 48-53, z 26-27.
- **Props (throwaway):** 939 instanced stand-ins (trees, pines, houses/chalets, fences/hedges, rocks, grass, crops). Triangle counts are set near the pack medians in ASSETS.md (tree 900, pine 1,020, house 2,108). One InstancedMesh per kind per chunk.
- **IsoCameraRig (kept, `src/render/cameraRig.ts`):** perspective FOV 22°, pitch 40° (35° by flag), yaw 45°, 3 zoom steps (phone 9/12/16, desktop 14/20/28), critically damped follow with a deadzone, lead and bounds, a lens shift for 55% framing, near/far solved per step. The portrait rule is implemented as written (solve horizontally, cap vertical at 26°).
- **Region tint:** `onBeforeCompile` patch on MeshStandardMaterial (`src/render/regionTint.ts`): R8 region map, `uSeason` grade/cover/fog rows, a one-tile smoothstep border (4 texel fetches), and a fog edge. `?release=1` runs a 4 s wave from the rime-line gate that changes uniforms only.
- **Occlusion:** 20-tile stencil lookup in `occ`, per-instance `aIslaFade` Bayer dither (35% visible, 200/300 ms), and a player silhouette using GreaterDepth. The target ring always draws on top (D-021).
- **Picking:** a grid DDA against the heightfield (`src/world/pick.ts`, unit-tested). A tap on a cliff face picks the tile on top of the cliff.
- **Jar fx:** 5×5 fx-texture tint plus one pooled 120-particle emitter, started and expired by a timer. **Actors:** capsule player plus 7 bobbing capsule clones. **`?bench`, `?taptest=1`, and `window.__isla`** (dev/test builds only; prod keeps `?bench`).
- **Tool:** `python3 -I tools/s1_capture.py` builds, serves, captures, and writes everything in this folder.

## Measured here (desktop-swiftshader, not representative)
| Check | 844×390 touch, zoom 12, DPR 1.5 | 1280×720 mouse, zoom 20 | Gate |
|---|---|---|---|
| Draw calls, normal frame | **41** (terrain 10, props 16, grass+crops 10, water 1, actors 3, emitter 1) | **52** | ≤80 Mid |
| Draw calls, shadow-refit frame | **80** (shadow pass +39) | **95** (+43) | ≤80 / cap 150 |
| Triangles, normal / refit frame | **200,878 / 484,718** | **246,850 / 571,738** | ≤150k: **FAIL** |
| Programs · JS heap | 7 · 8.5 MB | 7 · 8.8 MB | logged |
| CPU per frame (update + submit) p50/p95 | 1.1 / 2.4 ms | 1.4 / 2.7 ms | — |
| Occlusion update CPU, p95 / max | 0.0 / 0.1 ms (0.1 ms timer resolution) | 0.1 / 0.1 ms | ≤0.2 ms ✓ |
| Frame time p50/p95 (software GL, ~3 fps) | 300 / 450 ms | 483 / 633 ms | n/a here |
Also: 200 taps × 5 configs (FOV 22 at pitch 40 and 35; FOV 20/25/30 at pitch 40) gave **0 mis-picks** in every run (taptest-*.json). Of the aimed-at edge tiles, 32-40 per run were hidden behind a nearer cliff, so the visible surface wins. Top-edge tile ratio: 0.61/0.57/0.52/0.43 for FOV 20/22/25/30. Release: chunk builds 20 → 20 (no rebuild). Tint adds no draws, because it lives in the existing materials. Jar start: 0.2 ms CPU; expiry below the timer resolution. One chunk rebuild: 0.1-0.3 ms. Boot (swiftshader): world 13 ms, 20 chunks 49-72 ms, compileAsync 40-48 ms, first frame 74-108 ms. **First load: 166,875 B gz** (index.html + JS, from the Vite manifest; S2's character page excluded). The lazy debug chunks add 3,374 B. Console: only a favicon 404 and SwiftShader driver warnings.

## Findings for the Chief Architect / Sensei
1. **Triangles are over budget at pack-median counts.** Static props alone are 170-210k in view, and shadow-refit frames reach roughly 485-570k. Cutting it needs lower-poly or LOD curation for trees and houses, simpler shadow casters, and finer culling: each per-chunk InstancedMesh draws its whole chunk.
2. **Shadow refit rate:** the "refit after ½ tile" rule fires about 8×/s while walking (+39-43 draws per refit). Suggest a larger fitted box and a ≤4 Hz limit (ART §3.5).
3. **Portrait FOV:** under the 26° cap, every phone held upright renders at vertical 26° / horizontal 12.2° with the camera 56 m back, whatever FOV is picked. Sensei's FOV choice therefore only affects landscape and desktop. This needs a ruling (ART §5 vs ARCH §7).
4. A tap on a roof or tree picks the ground tile behind it; resolving objects through `occ` plus touch assist is S3 work. All terraces are 1 m cliffs with no ramps yet.
5. **Not built in S1** (out of this brief or cut by the timebox): pipeline-lite/codec comparison and the `?packs=1` loader (the flag only logs), skinned clones (S2), IslaMaterial vs Standard, tiers/auto-drop, context-loss recovery, storage/IDB, the ortho fallback (no gate failed).

## Only real phones can judge (pass table)
Frame-time p95 (mid ≤33 ms, low Android ≤40 ms, iPhone recorded) · tint GPU ≤0.3 ms and dither GPU <0.5 ms · emitter ≤0.5 ms and no start/expiry hitch >50 ms · first-frame hitch ≤50 ms · 10-minute iPhone Safari soak, heap, context loss · time to playable on 4G / mobile data · real-finger tap accuracy (the scripted test checks picker vs. render, not fingers) · actor skinning cost (S2).

## Sensei: run it on your iPhone and Android
1. On the laptop (same Wi-Fi as the phone): `npm ci`, then `npm run s1:build`, then `npm run s1:serve`. Note the `Network:` address it prints, e.g. `http://192.168.1.20:4173/`. Allow it through the firewall if asked.
2. **Bench:** open `http://<that address>/?bench&label=iphone-13` (use your model; `android-<model>` on Android). Hold the phone landscape, keep the screen on, and do not touch it for about 25 s. A box appears: tap **Copy JSON** and paste it to us; if copy fails, screenshot the box. Run it once more in portrait.
3. **Tap test:** open `/?taptest=1&label=iphone-13`; the result box appears within a few seconds. Repeat with `&pitch=35`, then `&fov=20`, `&fov=25`, `&fov=30`.
4. **By hand:** open `/` and tap cliff edges near the top of the screen; the cream ring marks the picked tile. Note any time it lands on the wrong tile. `/?release=1` plays the 4 s release once, 1.5 s after load.
