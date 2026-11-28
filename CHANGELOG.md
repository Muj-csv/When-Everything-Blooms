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
