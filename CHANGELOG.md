# CHANGELOG

## Phase 1 — Discovery & Planning (2026-11-27)
- Project repo, rules (CLAUDE.md) and briefs created.
- Asset audit of 677 models in 12 packs + 26 candy shaders + Pocket World reference (ASSETS.md, contact sheets).
- Owner interview (2 rounds) recorded; decisions D-001 to D-008.
- Council deliberation with seven specialists: R1 positions, R2 challenges (3 tension pairs), Chief Architect rulings, R3 converge.
- Planning docs authored: GAME_DESIGN.md, ARCHITECTURE.md, ROADMAP.md, TESTING.md, LICENSES.md, docs/design/WORLD.md, docs/design/ART_DIRECTION.md, docs/research/REFERENCE_GAMES.md.
- No game code yet (by design).

## Phase 1 — Creative direction locked (2026-11-27)
- Sensei chose Keeper of Small Weathers, titled "When Everything Blooms" (D-024..D-031). Pasintabi archived to docs/archive/.
- Rulings v2 (season model "the year grows back", weather jars, 0.3 priority scope, canonical numbers) and v3 (20 cross-doc fixes).
- Rewritten: WORLD.md (Brimble, the Wendlers, Wyn and Tamsin, regions, inhabitants, creatures, festivals, 0.3 content), GAME_DESIGN.md, ART_DIRECTION.md ("held light"), ARCHITECTURE.md (season + jar systems), ROADMAP.md (Options A/B/C), TESTING.md, LICENSES.md, REFERENCE_GAMES.md Part 2.
- Skeptic v2 review: verdict GO (conditional) for spikes, REFINE before feature work; 8 challenges and 6 opportunities sent to Sensei.
- Consolidated Game Design Document published as a doc.

## Phase 1 — Decisions applied (2026-11-27)
- Sensei accepted all recommendations and all six opportunities (D-032..D-036; rulings-v4).
- Scope: Option C (~54 weeks) is the plan; Part One milestone ~week 33; first friend build 0.3 now ~93 h, communicated as weeks 8–9.
- WORLD: tone softenings (Tamsin's own wish, keepdays hold no awareness, Rowan's letters in the held mailbag), clue 9 in Part One, held pocket, dawn footprints, Telltale compass, Almanac payoff, postcards, "unkeep" as the one let-go gesture.
- GAME_DESIGN: LetGo gesture (Hold/Toggle), held pocket rules, 2-tile frost beds + jar maths, Moonbean now Must, player Almanac, Keep a moment.
- ART / ARCHITECTURE / ROADMAP / TESTING updated to match; Exhale = 4 s everywhere.

## Phase 2 — Build 0.2 "walking skeleton" (2026-11-28)
First build a friend can control, on phone and PC. Smoke test: TESTING.md §7.5. Evidence: `docs/reference/s3/` (`tools/s3_capture.py`, SwiftShader; frame times there are not phone numbers).
- **Sim core** (`src/core`, `src/systems`, `src/world/walk.ts`, `src/data/{movement,actions,interactions}.ts`): fixed 60 Hz step, Commands in / Events out, no three.js / DOM / wall clock. Player with continuous position (render interpolates between steps), walk speed 4 tiles/s from data, collision from terrain + curated manifest `collision`, 8-dir A* (no corner cutting, deterministic tie-breaks, nearest-reachable fallback, 4k cap) with string pulling. `moveTo` / `moveDir` / `act`; dummy verb **till** on bare soil (25 ticks, tile changes at tick 13); render draws tilled soil as lifted furrows. 20 new unit tests (50 in total, 5 files).
- **Input** (`src/input/controls.ts`): tap = walk; tap soil = walk next to it and till; press-hold or drag across soil = till each tile (camera holds still); drag on grass = follow the finger; pinch / wheel / ± = zoom steps; WASD / arrows; E or Space (hold = repeat). Pointer Events only: one Command per tap (scripted check), a pinch never walks.
- **Camera** follows the sim's player within the walkable island; default zoom per orientation. Player height at default zoom (frame diff, DPR 3): **43 CSS px** in 390×844 (portrait starts at the 9-tile step), **33 CSS px** in 844×390 (12 tiles); it was ~17 px (dark pixels only) in the review.
- **Review fixes:** jar-FX demo no longer auto-plays (Test menu "Jar FX demo" / `?fx=1`); the Wendhouse gate wall moved off the east end of the hub road; spike stamp replaced by a small build tag `0.2 · <sha>`; sim lint bans now catch `new Date`, `crypto`, `globalThis.performance` and render/ui/input imports, and cover `content/`; `?bench` reports its worst frames.
- **Draws / triangles, worst frame on the 20 s `?bench` path (before → after):** phone 844×390 95 → 52 draws, 91k → 98k tris; phone 390×844 92 → 46 draws, 112k → 78k tris; desktop 1280×720 127 → 77 draws, 164k → 165k tris. Changes: terrain drawn in 2×2-chunk groups, cliff skirts and all static shadow proxies merged into one shadow caster each (a shadow refit is now 2 draws, ~13k tris), lighter forest dressing. Desktop worst-frame triangles stay over the 150k target (KI-3); the refit frame now adds ~13k shadow tris that used to be spread over ~30 draws. Before numbers: `bench-before-summary.json` (same script, tree at 6a8e5bd + the Artisan's halo work).
- Farm field cleared for tilling (crops only on the planted bed). Version 0.2.0.

## Phase 2 — Build 0.2.1 "top-down camera" (2026-12-02)
D-041 (Sensei: "flat top-down, exactly like Stardew"). The game stays 3D with its pack models and storybook shading; only the camera and what depends on it changed. Evidence: `docs/reference/s4-camera/` (`tools/s4_capture.py`, SwiftShader; frame times there are not phone numbers).
- **Camera** (`src/render/topDownRig.ts`, `src/data/camera.ts`): grid-aligned (yaw 0: +x right, south down), orthographic, oblique: ground tiles are squares, height shows at **k = 1.0** tiles per metre (`screen_y = -z + k·y`), so house fronts, characters and trees face the player at full height. Built as an ortho camera pitched atan(1/k) along the oblique view direction with a custom projection matrix (vertical extent × sin(pitch)), so three's culling, ray-casting, lighting and shadows see the true view direction; back faces are the north faces. k = 0.8 was screenshotted and reads flatter (shorter house fronts, player 68 vs 78 px in landscape) with no composition gain left after the content nudge, so k stays 1.0 (`?k=` / Test menu to compare).
- **Zoom** = tiles across the width, 3 steps (+/-, wheel, pinch): phone landscape 11/**15**/20, portrait 7/**9**/12, desktop 15/**20**/26 at 1280 px. Smooth follow centring the body; the view is clamped to the map rectangle (no void past the sea; an axis the map cannot fill is centred).
- **Player height at the default zoom (frame diff):** 844×390 **78 CSS px**, 390×844 **61 px**, 1280×720 **89 px** (0.2: 33 / 43 px). Smallest at the widest step: 59 / 46 / 69 px.
- **Picking** is the exact inverse of the projection plus the grid walk along the view direction: **0 mis-picks in 1,800 taps** (200 × 3 zoom steps × 844×390, 390×844, 1280×720), the same at k = 0.8.
- **Input:** WASD/arrows along the screen axes (W = north), no diagonal remap.
- **Occlusion:** Stardew-style: props south of the player that reach over it fade (dither to ~35%); the player silhouette now draws before the player, so the head no longer darkens the body (visible in the top-down view, also present in the old rig).
- **Light:** top-down sun from the upper front-left, south fronts lit; NPCs face the camera.
- **Content:** no tall dressing on the meadow strip south of the farm field or on the village green (their canopies covered the field, the start and the plaza). The RNG stream is kept, so other dressing is unchanged.
- **Comparison:** the 45° diorama rig stays behind `?cam=iso` and the Test menu toggle "Camera: Stardew / Diorama" (FOV/pitch buttons only there) for one round, then it is removed.
- **Draws / triangles, worst frame on the 20 s `?bench` path, shadow-refit frame included (iso rig → top-down, same build):** 844×390 52 → 30 draws, 95k → 52k tris; 390×844 45 → 34 draws, 95k → 64k tris; 1280×720 77 → 32 draws, 162k → 59k tris. The drop comes from the smaller visible area (no far ground toward the horizon). Desktop is now under the 150k target (KI-3 closed for the default camera). SwiftShader counts, not phone frame times.
- 17 new unit tests (67 in total, 6 files): projection inverse round-trip, the three camera against the pure maths, back faces, map-edge clamp, zoom sets, picking (flat, cliff front, against three's ray), WASD mapping, cover test, flags. Version 0.2.1.

