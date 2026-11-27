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

## Measured here with the greybox stand-ins (desktop-swiftshader, not representative; now `*-grey.json` / `*-grey.png`)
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
5. **Not built in S1** (out of this brief or cut by the timebox): the codec comparison (pipeline and pack loader: see Real assets below), skinned clones (S2), IslaMaterial vs Standard, tiers/auto-drop, context-loss recovery, storage/IDB, the ortho fallback (no gate failed).

## Only real phones can judge (pass table)
Frame-time p95 (mid ≤33 ms, low Android ≤40 ms, iPhone recorded) · tint GPU ≤0.3 ms and dither GPU <0.5 ms · emitter ≤0.5 ms and no start/expiry hitch >50 ms · first-frame hitch ≤50 ms · 10-minute iPhone Safari soak, heap, context loss · time to playable on 4G / mobile data · real-finger tap accuracy (the scripted test checks picker vs. render, not fingers) · actor skinning cost (S2).

## Sensei: run it on your iPhone and Android
1. On the laptop (same Wi-Fi as the phone): `npm ci`, then `npm run s1:build`, then `npm run s1:serve`. Note the `Network:` address it prints, e.g. `http://192.168.1.20:4173/`. Allow it through the firewall if asked.
2. **Bench:** open `http://<that address>/?bench&label=iphone-13` (use your model; `android-<model>` on Android). Hold the phone landscape, keep the screen on, and do not touch it for about 25 s. A box appears: tap **Copy JSON** and paste it to us; if copy fails, screenshot the box. Run it once more in portrait.
3. **Tap test:** open `/?taptest=1&label=iphone-13`; the result box appears within a few seconds. Repeat with `&pitch=35`, then `&fov=20`, `&fov=25`, `&fov=30`.
4. **By hand:** open `/` and tap cliff edges near the top of the screen; the cream ring marks the picked tile. Note any time it lands on the wrong tile. `/?release=1` plays the 4 s release once, 1.5 s after load.

## Real assets (D-037..D-039, 2026-11-27)
The default build now draws the actual pack models; `?grey=1` (also `#grey=1`, honoured in prod, and two test-menu buttons) swaps them for the greybox stand-ins on the same placement. Crops stay code-built (D-037). If a bundle fails to load, the app falls back to grey by itself and logs it.

**Pipeline** (`npm run assets:scan`, `npm run assets:build`; `tools/pipeline/`, Node + `@gltf-transform/core|extensions|functions` 4.5.1 + `draco3dgltf` 1.5.9, pinned exact, nothing else installed). `scan.mjs` writes `content/assets/catalog.json` (534 models in the 9 readable packs; cardboard, fall-guys and candy-shop are never opened). `content/assets/curation.json` holds 54 models: id, pack/file, scale, footprint, tags, collision, shadowCaster, occluder. `build.mjs` validates it (`validate.mjs`, shared with the unit tests), flattens each model's nodes into world space, bakes scale and a bottom-centre pivot into the vertices, dedupes atlases by content hash (one per pack: 7 atlases, 0.9-36 KB each), welds, dedups, prunes, re-applies Draco (edgebreaker, 14/10/12-bit) and writes one `public/assets/<pack>.glb` per pack plus `public/assets/manifest.json` (ARCHITECTURE §15 schema; `licence: "UNVERIFIED"`, `attributionRequired: true` until the LICENSES.md ledger exists). It also copies three 0.187's Draco wasm decoder to `public/draco/`.
- **Curated (54):** nature 21, noel 14 (snow pines, rocks, bush, rime-line fence, 2 chalets, streetlight, icicles, log pile, penguin-02 as the hushbill), castle 6 (2 small houses at ×1.35, well, Wendhouse wall + tower, windmill-02), beach-2 4 (jetty, rowboat, shop-01 as the honesty counter, stilt cabin), golf 4 (wooden fence, vine fence, flowery arch, green windmill), construction 3 (planks ×0.5, ladder ×0.6, wheelbarrow), street-furniture 2 (lamp, bench). No casino, no excluded pack or item.
- **Not applied:** the Artisan's atlas remaster. `content/atlas-remaster.ts` does not exist yet, so the base atlases ship unchanged, including the hushbill (an un-tinted penguin) and noel's 1024² atlas (not yet downsampled). Windmill sail animations are dropped (held regions: the sails stand still; listed per model in `animsDropped`).
- **Deviations from ARCHITECTURE §15 (for the Chief Architect to log):** manifest at `public/assets/manifest.json` (not `src/data/`), curation as JSON in `content/assets/` (not `.ts`), decoder in `public/draco/` (not `public/decoders/draco/`), all per this brief. Atlases stay embedded in each pack GLB (one per pack, so nothing is duplicated); external `atlas.<variant>.webp` files come with the remaster.

**Runtime.** `render/assetLibrary.ts` fetches the manifest and loads the bundles with GLTFLoader + DRACOLoader (self-hosted decoder). Each pack atlas gets one `MeshStandardMaterial` patched with the S1 region tint (`patchWithRegionTint`), so held-edge tint, the Exhale wave, jar fx and the occluder dither all go through the same patch on pack materials (held edge and Exhale checked in the screenshots). IslaMaterial v0 is not used: its header says it does not read `uRegionMap`/`uSeason` yet. `render/packProps.ts` makes one InstancedMesh per model for the whole island (not per chunk) and culls per instance: when the camera moves, visible instances are compacted to the front of the buffers and `count` is set (0.1-0.2 ms CPU here for 755 instances). Casters get their shadow reach as a margin. Placement lives in `content/maps/island-s1.ts` (hand-placed set pieces, stamps, fence runs, per-tile rules, all by asset id) and `world/props.ts` reads footprints from the manifest.

**Shadows (ruling: ≤4 Hz, bigger box).** The fitted box is padded by 7 m, refits when the focus moves 4 m or the zoom changes, and never runs faster than 4 Hz. On a refit frame, casters are culled against the view grown by their reach + 5 m, and clipped to the shadow box. Bench: 8 refits in 20 s (phone viewport), 6 in 20 s (1280×720); S1 measured about 8 per second. Rustlewood trees cast no map shadows (ART §2 autumn: leaf dapple replaces canopy casters), and neither do grass, flowers, small rocks, fences, the well, the arch, the big snowy rock or the hushbills. **Decimated shadow proxies were not built:** gltf-transform `simplify()` needs `meshoptimizer` (ARCHITECTURE §1 pins 1.3.0), which this brief did not allow installing.

**Measured (desktop-swiftshader, not representative; frame times meaningless).** Same bench path and viewports as S1. "Before" is the S1 greybox (`bench-*-grey.json`); "after" is the pack models (`bench-desktop-swiftshader*.json`).
| | 844×390 touch, zoom 12: before → after | 1280×720 mouse, zoom 20: before → after | Gate |
|---|---|---|---|
| Normal frame draws / tris | 41 / 200,878 → **44 / 71,853** | 52 / 246,850 → **56 / 125,721** | ≤80 / ≤150k ✓ |
| Steady median draws / tris | 79 / 408,286 → **47 / 66,637** | 105 / 566,790 → **72 / 122,333** | ✓ |
| Shadow-refit frame draws / tris | 80 / 484,718 → **79 / 142,273** | 95 / 571,738 → **93 / 197,455** | phone ✓; desktop over 150k |
| Worst frame in run (tris) | 515,302 → 181,123 | 624,342 → 262,897 | refit frames |
| Props-static bucket tris | 169,880 → 43,489 | 210,120 → 79,759 | — |
| Shadow pass on a refit frame | +39 / 283,840 → +35 / 70,420 | +43 / 324,888 → +37 / 71,734 | — |
| CPU per frame p50 / p95 | 1.1 / 2.4 → 2.1 / 5.0 ms | 1.4 / 2.7 → 1.9 / 5.3 ms | — |
| Programs · JS heap | 7 · 8.5 MB → 8 · 14.1 MB | 7 · 8.8 MB → 8 · 14.2 MB | logged |
The 1280×720 refit frame (197k) and the worst frames (refit frames during walking) still go over 150k. The fix is decimated shadow proxies (needs `meshoptimizer`) or fewer desktop casters. Normal frames are inside budget on both viewports. Tap test: 200 taps × 5 configs, **0 mis-picks** (picking is terrain-only; props do not change it yet). Release: 20 → 20 chunk builds. Boot here: manifest 8-9 ms, 7 bundles fetched + Draco-decoded in parallel 216-234 ms, compileAsync 30-40 ms, first frame 110-115 ms.

**Download (gzip -9, `bundle-size.json`).** First load **661,678 B** = JS 193,628 (was 166,875 total; GLTFLoader + DRACOLoader add about 27 KB) + index.html 393 + assets 467,657: manifest 2,546 · nature 81,918 · castle-low-poly 88,445 · noel 116,658 · beach-2 43,904 · construction 12,570 · golf 43,254 · street-furniture 3,475 · Draco wasm 63,215 + wrapper 11,672. Inside the 450 KB JS and 5 MB caps.

**Screenshots:** `fov20/22/25/30-pitch40.png`, `pitch35-fov22.png`, `held-edge.png`, `release-mid.png`, `release-end.png`, `portrait-fov22.png`, `occlusion-ring.png`, `jar-fx.png`, `bench-overlay.png`; greybox originals as `*-grey.png`. `python3 -I tools/s1_capture.py` serves the test build with Python's static server, because `vite preview` will not start while another preview of this repo holds Vite's process lock. Console: one 404 (no favicon exists) plus SwiftShader driver warnings.

**Tests:** `tests/unit/assets.test.ts`: the curation passes the validator; the validator rejects an excluded pack, an unknown file, scale 40, an unapproved casino prop and a street bus; baked sizes are 5 cm-16 m; the manifest matches the curation one to one; each bundle exists with `licence: "UNVERIFIED"`; no excluded/casino/candy pack; no excluded name in `public/assets`; the decoder is self-hosted; pack gz total under 1.5 MB; every map id exists; every set piece places without overlap; every curated model is used.

## Real assets, round 2 (characters, local dither, shadow proxies; 2026-11-28)
- **Characters (D-038):** `render/characterActors.ts` puts the Artisan's v2 `ChibiActor` kit in the scene through its public API (`render/character/index.ts`, `createIslaShared`/`createRampAtlas`/`createIslaMaterial`, ANIM timings via the actor). The player walks/idles from its velocity and faces its heading. Wyn, Fen, Oswin, Corwin and Pell idle where `NPC_SPOTS` in `content/maps/island-s1.ts` puts them (6 actors, ≤8 per R-07). Body plus ink hull is 2 draws per actor. The player silhouette is a skinned GreaterDepth copy, and the ring still draws on top. Off-screen NPCs are hidden (mesh visibility) and do not tick. Corwin's lantern is the pack `lantern` (castle lantern-01, curated at ×0.35, tag `attachment`) hung on his `lantern` socket. `?grey=1` keeps capsules and greybox props.
- **Occluder dither:** limited to a soft screen-space circle (1.75 m radius around the player, projected each frame; smoothstep edge from 55% to 100% of the radius), and only to fragments nearer the camera than the player (`uIslaPlayer` in `regionTint.ts`). The per-instance fade still picks which occluders may dither.
- **Shadow proxies:** `meshoptimizer` 1.3.0 (pinned exact, approved this round) drives gltf-transform `simplify` in the pipeline. Each caster gets a welded, position-only `<id>__shadow` node at 10% of its triangles (error 0.08), e.g. house 2,304 → 230 and wendmill 4,196 → 410. At runtime proxies sit on layer 1, which only the shadow camera renders. They have their own instance set (casters whose shadow can reach the view, plus the refit travel margin on a refit frame), so main meshes draw only what is in view. Terrain casts through skirt-only meshes; flat tops never shade anything. Refit: box pad 6 m, refit after 3 m of travel or a zoom change, capped at 4 Hz.
- **Fixed:** the refit-frame cull used the shadow camera's matrices from the *previous* refit, because three updates them only inside `render`. Pack-mode boot frames therefore drew without prop shadows. The cull now calls `sun.shadow.updateMatrices` first. Round 1's refit-frame figures included this error, plus full-detail margin instances in the main pass.

| desktop-swiftshader, not representative | 844×390 touch, zoom 12 | 1280×720 mouse, zoom 20 | Gate |
|---|---|---|---|
| Normal frame draws / tris | 45 / 69,494 | 56 / 117,617 | ≤80 / ≤150k ✓ |
| Steady median · max (tris) | 63,761 · 89,395 | 123,119 · 161,987 | max over 150k on desktop (one frame) |
| Shadow-refit frame draws / tris | **76 / 74,355** | **91 / 123,461** | tris ✓; desktop draws over the 80 target (cap 150) |
| Shadow pass on a refit frame | +31 / 4,861 | +35 / 5,844 | — |
| Actors bucket | 5 draws / 7,288 | 9 / 13,128 | — |
| Refits in the 20 s path · shortest gap | 11 · 768 ms | 8 · 1,239 ms | ≤4 Hz ✓ (≤1.3 Hz measured) |
| CPU p50 / p95 · programs · heap | 2.1 / 4.0 ms · 14 · 19.4 MB | 2.6 / 7.3 ms · 14 · 12.8 MB | — |
Tap test 200 × 5 configs: 0 mis-picks. Release: no chunk rebuild. First load **702,458 B gz** (JS 213,260; assets 488,805, of which castle 99,163 and noel 121,362 include the proxies). Programs rose from 8 to 14 with the character materials. New shot: `characters-close.png`. `fov22-pitch40.png`, `held-edge.png`, `portrait-fov22.png`, `release-*.png`, bench and taptest JSON were re-captured.
