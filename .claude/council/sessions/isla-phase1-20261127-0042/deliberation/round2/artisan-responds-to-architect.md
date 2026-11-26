# Artisan Response to Architect — Round 2 (Challenge)
Session isla-phase1-20261127-0042 · 2026-11-27 · Inputs: my round1/artisan.md, round1/architect.md, Chief Architect's GLB measurement.

## (a) Their position, fairly
- three.js r186 + TS + Vite. A **three.js-free sim core** (Commands in, Events out, seeded RNG, fixed 60 Hz step) and a render layer that only projects state.
- 1 m tile grid, 16×16 render chunks, areas as separate scenes. Tile picking uses ray-vs-height-plane intersection, not mesh raycasts.
- **Ortho iso camera** behind an `IsoCameraRig` interface: yaw 45°, pitch 30–35° (they left the angle to me), 3 zoom steps, shadow map static-updated and refit on camera move.
- A **gltf-transform pipeline** (scan → curation → bake/strip/bundle/Meshopt → manifest) with **one material per pack** and the Artisan shading override. Instanced/Batched meshes per chunk. Custom shaders capped at ≤4 so a WebGPU port stays cheap.
- Hard phone budget: **≤80 draw calls including the shadow pass (150 hard)**, ≤150k tris, ≤5 MB gz first download. Silhouette pass now, dither-fade "later".

**Correction to my own Round 1, using the Chief's measurement.** I wrote "72% / 18.3 MB is the same atlas embedded again". That is wrong: 18.3 MB is *all* embedded images, and the duplicate share is **14.3 MB (56%)**. Unique images are **52 files = 4.0 MB**, not "~10 atlases ≈ 0.3 MB". Geometry is 25.5 − 18.3 = **7.2 MB** for the whole library, so my "~7 MB" geometry figure stands. My "cardboard = 6.4 MB of atlases" cannot fit inside a 4.0 MB unique total, so I withdraw it until it is re-measured (cardboard is excluded anyway).

## (b)+(c) Tensions

### 1. Camera projection — **Modify**
**Reasoning.** Neither engineering argument for ortho holds against a 20° perspective camera. Their own picking method (ray vs plane `y=h`) works unchanged for any camera. At 20° FOV the visible ground is a near-rectangle trapezoid, so shadow refit costs only a slightly larger box. My mist is height- and edge-based, not depth-based, so it survives ortho. The real difference is perceptual: does the island read as "real 3D" (Sensei's words) or as a flat board? That cannot be settled on paper, so I won't call it a non-negotiable. I accept their 3 discrete zoom steps, defined as visible tile width (phone 9/12/16, desktop 14/20/28).
**Resolution.** `IsoCameraRig` ships both projections behind `?cam=ortho|persp`, with pitch as a config value. **Tie-break: if the test is a tie, ortho wins**, because it is simpler and parallel lines stay exact for the editor.
**Phase 2 spike.** Use one dressed chunk. Render 4 screenshot pairs (ortho/persp × pitch 35°/40°) at the same framing. Run a blind preference test with Sensei and 3 friends. Then run a picking test: 50 scripted taps on terrace edges with each camera, 0 misses required. Sensei picks; log it in DECISIONS.md.

### 2. Occlusion — **Modify** (silhouette now, dither in the same spike, not "later")
**Reasoning.** We already agree on the silhouette. My player x-ray is their silhouette pass (`GreaterDepth`, +1 draw per actor). But a silhouette only shows the *actor*. Dense orchards and palm groves also hide the **tile you are about to hoe and the ripe crop**. That is a readability failure in a farming game, not polish. Their version is better than mine: a per-instance fade attribute keeps the dither compatible with Instanced/BatchedMesh and costs 0 extra draws. I adopt it.
**Resolution.** Phase 2 ships the silhouette. The dither ships in Phase 2 behind a flag, inside `IslaMaterial` (a `#define OCCLUDER_FADE` branch, so no new shader). One fix on my side: the silhouette gets its own token `actor.xray #2b2545`, separate from `interact.ink #3a2a3f` (I mixed them up in Round 1).
**Phase 2 spike.** Run a scripted 60 s walk plus a hoe pass through the densest authored grove. Log the % of frames where the targeted tile is >50% hidden, from an ID-buffer readback in `?debug` only. If >5%, the dither is on by default from Phase 2. Also measure the GPU cost of dither on vs off; it must be <0.5 ms on the mid reference phone.

### 3. Phone budget — **Modify (adopt theirs)**
**Reasoning.** My "≤150" was their hard limit, not a target. Their numbers are stricter and are the right gate. Allocation at Mid tier, default zoom, ~6 visible chunks:

| Bucket | Draws | Bucket | Draws |
|---|---|---|---|
| Terrain chunks | 6 | Water + sky | 2 |
| Static props (BatchedMesh per atlas per chunk, ~3 atlases visible) | ~18 | Actors (player + 3 NPCs) + silhouettes | 8 |
| Grass + crops (instanced per chunk) | ~10 | Target ring + rim | 3 |
| Ambient layer (I cut it from 10 to **≤6**) | 6 | Shadow pass (casters only, per manifest) | ~20 |
| **Total** | **≈73 / 80** | | |

**Resolution.** Adopt **≤80 target / 150 hard (incl. shadows), ≤150k tris, ≤5 MB gz**. Art fits inside it: first-load atlases are capped at **≤0.6 MB WebP** (base season only; other seasons and the dungeon variant are lazy-loaded). Grass density drops before draw calls rise. Any new effect must name the bucket it draws from.
**Phase 2 spike.** Run `?bench` on the densest spot and record `renderer.info.calls` per bucket (tag each draw with a label). Gate: p95 ≤ 16.7 ms on the mid phone and ≤ 33 ms on the low one.

### 4. Atlas remaster vs gltf-transform pipeline — **Modify (split ownership)**
**Reasoning.** The remaster is an *art decision expressed as data*. The pipeline is *engineering code*. Keeping them separate means agents never touch each other's files (CLAUDE.md "one agent per file"). The remaster has to run on the **52 unique images, deduped by hash**, before bundling, because every model then points at one shared atlas.
**Resolution.**
- **Architect owns** `tools/` and adds a step `assets:atlas` between (b) strip and (c) bundle: hash-dedupe the images, apply the recipe, write `models/<pack>/atlas.<variant>.webp`, and record the atlas hash and variant list in the manifest.
- **Artisan owns** `content/atlas-remaster.ts`, typed data covering per-pack HSV targets (S 0.45 / V 0.68), swatch recolour rectangles (castle roofs and stone, construction orange), season variants, and R8 emissive masks. Artisan also owns the approval contact sheets.
- **Pipeline bakes my per-model data**: `swayAmp` × height weight goes into one vertex attribute (`_SWAY`), and the manifest gains `castsShadow`, `occluder` and `emissiveMask` from the curation file.
- **IslaMaterial plugs in here.** `AssetLibrary` calls a single factory, `createIslaMaterial({atlas, variant, defines})`, at `render/materials/IslaMaterial.ts`. Artisan writes it, Architect reviews it. There is one instance per atlas. Uniforms come from their pure `lighting(minute, season, weather)` function. My grading LUT lives in `data/lighting.ts` (plain numbers, three.js-free, unit-testable).
- **Shader count stays ≤4**: IslaMaterial (props, terrain via `#define TERRAIN`, crops, characters, dither), water, sky, and a trivial unlit pass for silhouette and rim.

**Phase 2 spike.** Run a golden-sheet test: render every core pack's contact sheet through pipeline + IslaMaterial at the "day" LUT. The mean S and V of each pack must be within ±0.05 of target, and Sensei signs off the sheets. A compile check must also pass: IslaMaterial compiles on Mesh, InstancedMesh, BatchedMesh and SkinnedMesh in r186.

### 5. Character tech — **Maintain**
**Reasoning.** It fits the render/sim split cleanly. A character is a render-only `ActorView`, and the sim exposes only `{pos, facing, action, actionStartTick}`. Rigid-skinned chibis *are* a `SkinnedMesh` + `AnimationMixer`, so I propose **one ActorView kind instead of two**: the procedural chibi and the CC0 fallback share the same code path, and the switch is just an asset swap. Each character is 1 draw (+1 silhouette). Bones are ~10, well under uniform limits. SkinnedMesh can't be instanced, so visible actors are capped at 6 on phones.
**One contract to add.** Animation timing must never drive gameplay. Action durations live in `data/actions.ts` as `{durationTicks, impactTick}`. The sim applies the tile change at `impactTick` (deterministic, and safe for future co-op). Clips are authored to match: the 120 ms anticipation + 90 ms strike for hoe = impact at tick 13 at 60 Hz.
**Phase 2 spike.** Build the player procedurally with idle, walk and hoe. Show 3 friends a side-by-side against a licence-verified CC0 rigged base (Scout) and ask for a "feels good" rating. If ours scores below 4/5 on average by the end of the spike, switch to fallback B through the same ActorView.
