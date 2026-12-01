# ARCHITECTURE.md — Isla technical source of truth (game: "When Everything Blooms")

Owner: Architect. Status: **Proposed** (Phase 1 planning; no production code starts until the owner approves). Binding inputs: CLAUDE.md, DECISIONS.md D-001…D-022, rulings R-01…R-12 and `rulings-v2.md` V-01…V-11, `docs/brief/03-final-creative-direction.md`.
Tags: **UNVERIFIED** = not yet measured or tested by us; it gets checked in the spike or task named next to it.
The core systems are **concept-agnostic** (R-01). The game's world, names and story live in `docs/design/WORLD.md`; no module below names a region, creature or festival. Region ids (`hub`, `spring`, `summer-coast`, `autumn`, `winter`, `observatory`, `sanctuary`) are data keys only.
**Canonical numbers (V-10) live in §17; other docs reference them.**
**Planning scope (D11, rulings v4):** Option C (compact full arc, ~54 weeks) is the plan; Option A "Part One" (~33 weeks) is a milestone release on the way. Nothing below depends on the scope: save schema 1 and the contracts are the same for both.

## 1. Stack and pinned versions
Versions were read from the npm registry on 2026-11-27. They are pinned exactly (no `^`). The set has been checked only against declared `peerDependencies`; **UNVERIFIED** until the Phase 2 scaffold installs and builds it.

| Package | Pin | Why (one line) |
|---|---|---|
| `three` | 0.187.0 | The engine. Latest stable (2026-10-30). If `IslaMaterial` fails to compile on it in S1, fall back to 0.186.0 |
| `preact` + `@preact/signals` | 11.2.0 / 2.11.4 | Many stateful screens (shop, sell box, sleep card, settings, credits, bug report). JSX, ~6 KB gz, about 1/10 the size of React |
| `idb-keyval` | 6.3.0 | The smallest sane IndexedDB wrapper (<1 KB) for save slots |
| `lil-gui` *(lazy, dev/debug only)* | 0.21.0 | Debug overlay controls. Never in the main bundle |
| `typescript` | 6.0.3 | Strict mode. Pinned below 6.1 because `typescript-eslint` supports `<6.1.0`. TS 7.x is out but the lint tooling does not support it yet |
| `vite` | 8.4.0 | Bundler and dev server (CLAUDE.md convention) |
| `vitest` | 5.1.2 | Headless unit tests of the three.js-free sim. Shares the Vite config |
| `@playwright/test` | 1.65.1 | Smoke tests (chromium + webkit), `?bench` automation, icon rendering |
| `eslint` + `typescript-eslint` | 10.15.0 / 8.74.0 | Enforces module boundaries and bans `Math.random`/`Date` in the sim |
| `@gltf-transform/core`/`extensions`/`functions` | 4.5.1 | The asset pipeline: dedupe, strip, bake, bundle, compress |
| `draco3dgltf` | 1.5.9 | Draco encode/decode in the pipeline. The runtime decoder is self-hosted (R-09) |
| `meshoptimizer` | 1.3.0 | Only for the S1 Meshopt-vs-Draco size/decode comparison |
| `sharp` *(build only)* | 0.35.5 | Atlas remaster image ops (Artisan's recipe). Needs a DECISIONS.md entry |
| `tsx` | 4.23.15 | Runs the TS tool scripts with no build step |

**Not adopted (threshold that would change it):** physics engine (a mechanic needs rigid bodies) · ECS library (>5k entities updated per frame) · navmesh (non-grid walkable geometry) · state library (signals + one `GameState` suffice) · a post-processing package (desktop-High effects use three's own `three/addons` passes in a lazy chunk, §7; never on phones) · Howler (raw Web Audio falls short) · Tiled (replaced by the in-game editor) · service worker/PWA (Phase 3+, after the version-check flow) · network transport (co-op phase).

## 2. Engine verdict (full matrix in council round1/architect.md §A1)
| Option | Score /85 | Verdict | Deciding reason |
|---|---|---|---|
| **three.js + TS + Vite** | **73** | **Adopt** | Smallest download (~0.2 MB gz core), full control of draw calls on phones, plain TS modules that coding agents and CI can test |
| PlayCanvas | 68 | Not for us | Its main advantage is the cloud editor, which clashes with local files under git plus coding agents |
| Babylon.js 9 | 65 | Assess | Strong, but it is a new API, and we skip most of the features it bundles |
| Godot 4.6 web | 55 | Hold | Multi-MB WASM runtime, weak web debugging. Revisit only if native/Steam becomes the main target |
| Unity 6 Web | 41 | Hold | Heaviest download and the slowest web iteration loop |

Renderer: `WebGLRenderer` (WebGL 2). We keep ≤4 custom shaders so a later `WebGPURenderer`/TSL port stays one module. WebGPU is **Assess** until Phase 5.

## 3. System diagram
```mermaid
flowchart LR
  KB[Keyboard / mouse] --> IN[input/ to Commands]
  TP[Touch] --> IN
  UI[ui/ Preact overlay] -->|Commands| Q[Command queue]
  IN --> Q
  Q --> SIM
  subgraph SIM [Sim core - no three.js, no DOM]
    LOOP[Fixed 60 Hz step] --> SYS[systems: clock, season, movement, collision, path, interaction, farming, weatherfx, inventory, shop, restoration]
    SYS --> ST[(GameState)]
  end
  SYS -->|Events| BUS[Event bus]
  BUS --> UI
  BUS --> AU[audio/]
  BUS --> RD[render/ three.js]
  ST -. read-only selectors .-> RD
  ST -. read-only selectors .-> UI
  SV[save/] <--> ST
  SV --> IDB[(IndexedDB + export file)]
  RD --> AL[AssetLibrary] --> MF[manifest + pack bundles + Draco decoder]
  RD -. lazy, desktop High only .-> POST[render/post chunk]
```

Frame order: `input.poll → sim.step(1/60) × n (accumulator, max 5) → events.flush → render.sync(state) → renderer.render`. The frame delta is clamped, and the accumulator is reset when the tab becomes visible again.

## 4. Folder structure (extends the CLAUDE.md `src/` convention; the Chief Architect must approve the added folders)
```
src/
  main.ts       boot: capability check → manifest → save → loop; WebGL-unsupported fallback
  core/    ⛔  loop, commands, events, rng (seeded streams), ids, log (ring buffer), config, GameState types
  world/   ⛔  Area, TileMap (typed arrays), regionMap, occupancy, footprints, coords, chunk index
  systems/ ⛔  clock, season, movement, collision, pathfind, interaction, farming, weatherfx, inventory, shop, restoration, almanac  (Phase 4: schedule, friendship, dialogue)
  save/    ⛔  schema, migrations/, serialize, storage (IndexedDB), export/import
  data/    ⛔  items, crops, jars, actions, interactions, restorations, seasons, lighting (Artisan), asset-manifest.json + credits.json (generated)
  input/       pointer/touch/keyboard → Commands; highlight-before-commit
  render/      renderer, TopDownCameraRig (+ IsoCameraRig until D-041 sign-off), AssetLibrary, materials/IslaMaterial.ts (Artisan), terrain, props, crops, actors, occlusion, picking, fxLayer, capture/ (lazy), post/ (lazy)
  ui/          HUD, seed hotbar, shop, sell box, sleep card, Remember card, settings, credits, bug report, onboarding hints
  audio/ · debug/ (overlay, bench; lazy) · editor/ (dev builds only, after the PNG bootstrap)
content/  areas/*.json, maps/*.png, assets.curation.ts, atlas-remaster.ts (Artisan), anims/
tools/    asset pipeline, content:validate, licence ledger → manifest, banned-name check
public/   assets/ (generated, committed), decoders/draco/, version.json · tests/ unit/, e2e/, fixtures/saves/
```

⛔ = must not import `three`, the DOM or `window`, and must not read `Math.random`, `Date` or `performance.now`. This is enforced by ESLint `no-restricted-imports`, and those tests run in Node with no jsdom. The raw packs (`/home/claude/assets/`, read-only) **never enter the repo**. CI cannot reach them, so the pipeline runs locally and its curated output (~1–2 MB) is committed. CI checks that the output matches the manifest hashes.

## 5. Module boundaries and the Command/Event contract
| Module | Owns | May read | May never |
|---|---|---|---|
| sim (`core/world/systems`) | all mutable game state | data tables | touch three.js/DOM; read the wall clock |
| input | device → Command mapping | camera ray (via render picking), selectors | mutate state |
| render | three.js scene, materials, camera | selectors, events | mutate state; decide gameplay |
| ui | DOM overlay | signals fed by events and selectors | mutate state (only emits Commands) |
| save | serialization, storage, migrations | GameState | run during a sim step (it saves between steps) |

```ts
type TileRef = { area: AreaId; i: number }            // i = z * width + x
type Command =
  | { t: 'moveDir'; dx: number; dz: number }           // keys/stick, held
  | { t: 'moveTo'; tile: TileRef }                     // tap/click on walkable ground
  | { t: 'act'; tile: TileRef; hold?: 'repeat' | 'release' }  // auto-tool: the sim resolves the verb (§9)
  | { t: 'selectSlot'; slot: number }
  | { t: 'useJar'; slot: number; tile: TileRef }       // tile = centre of the effect (§12)
  | { t: 'buy'; item: ItemId; qty: number } | { t: 'sell'; slot: number; qty: number }
  | { t: 'deliver'; restoration: RestorationId } | { t: 'sleep' }
  | { t: 'dbg'; op: string; args?: unknown }           // dev/test builds only; rejected in prod
type Envelope = { seq: number; tick: number; actor: PlayerId; cmd: Command }  // actor = co-op seam
type GameEvent =
  | { e: 'actionStarted'; actor: PlayerId; verb: Verb; tile: TileRef; impactTick: number }
  | { e: 'tileChanged'; tile: TileRef; flags: number }
  | { e: 'cropChanged'; tile: TileRef; crop: CropId; stage: number }
  | { e: 'itemsChanged'; inv: InventoryId } | { e: 'coinsChanged'; delta: number }
  | { e: 'restorationCompleted'; id: RestorationId } | { e: 'dayStarted'; day: number }
  | { e: 'seasonReleased'; region: RegionId; season: SeasonId; newToCalendar: boolean }
  | { e: 'seasonChanged'; season: SeasonId }           // hub calendar rolled over
  | { e: 'weatherEffectStarted'; id: number; type: WeatherType; area: AreaId; x0: number; z0: number; w: number; d: number }
  | { e: 'weatherEffectEnded'; id: number }
  | { e: 'footprintsLaid'; area: AreaId; steps: { x: number; z: number; yaw: number }[] }  // dawn (§10)
  | { e: 'commandRejected'; seq: number; reason: RejectReason }
  | { e: 'pathPlanned'; actor: PlayerId; goal: TileRef; end: TileRef; partial: boolean }  // 0.2: partial = walk to nearest, marker shakes
```
**Implemented in 0.2** (`src/core/commands.ts`, `src/core/sim.ts`): `moveDir`, `moveTo`, `act` (verb `till`); events `actionStarted`, `tileChanged`, `commandRejected`, `pathPlanned`. A tap `act` replaces queued acts; `act {hold:'repeat'}` appends (≤8 queued, data/movement.ts).

Rules: Commands are validated, then applied or rejected with a reason event. Events are synchronous, typed and flushed once per frame. The last 200 Envelopes are kept for bug-report replay. Commands are the future co-op boundary (host-authoritative, not lockstep; only the daily tick must be bit-exact). **Player-visible world changes that are consequences, not intents (a season returning, an effect expiring) are Events emitted by systems, never Commands.**

## 6. World grid, chunks, areas
- **Grid:** 1 u = 1 m = 1 tile (D-008). Each area holds typed arrays: `terrain: Uint8` (grass/sand/soil/water/path/cliff), `height: Int8` (integer **1 m** levels + ramp tiles), `flags: Uint8` (tilled, watered, blocked, noBuild), `occ: Uint16` (occupying object index), `region: Uint8` (index into the region table; baked from the map PNG, §10).
- **Sizes:** the full island greybox is 80×64 (S1, R-09). The 0.3 slice is ≤48×36 playable tiles (R-08). Tiles outside the slice stay in the data and are gated by a barrier prop line, a tint and a fog edge at the held-region border (V-04), not cut.
- **Chunks:** 16×16 tiles, used for rendering only (0.2: the mesher's edit unit; drawn in 2×2-chunk groups, and the cliff skirts and all static shadow proxies are each one merged layer-1 caster, measured in docs/reference/s3). 80×64 gives 5×4 = 20 terrain chunks, about 6 visible at default zoom. Each chunk has one terrain mesh and one prop batch per atlas, culled per chunk. A tile edit rebuilds one chunk (<1 ms target, **UNVERIFIED**). No streaming below ~256×256 tiles.
- **Areas = separate scenes:** the outdoor island plus interiors. The state of every area always stays in memory. Only the current area's view is built; a door does fade → dispose → build. Off-screen areas still run the daily tick.
- **Authoring:** bootstrap from a hand-painted PNG map (R = terrain, G = height, B = region index) + a JSON object list; later an in-game editor (dev builds only) saves `content/areas/<id>.json` through a Vite dev-server endpoint. Prod has no write path.
- **Held pocket (O1):** a 3-4 tile sub-area of `winter` just inside the rime-line. It is **not a region id** (no new save entry): it is an extra region-map value (e.g. 7) whose region-table row says `{region: 'winter', pocket: true, windMul: 0.15}`, so `effectiveSeason` and `uSeason` are unchanged. The collider change is data: the rime-line barrier has one gate segment (`collision: none`) and its `blocked` tiles are cleared for the pocket; the exit is free. The UI selector `clockLabel(state)` returns `"—:—"` while the player's tile has `pocket` and `regions.winter.released` is false; sim time keeps running. Render and audio read the same row (wind ×0.15, snow hangs at head height, muffled steps; ambient bucket only). The icicle fill spot (`fillSpots`, §12) is an authored tile inside it; no farming flags there.
- **Authored layer vs player layer:** `content/areas/<id>.json` is the baseline, and every authored object has a stable `uid`. Player changes are a separate layer (§14). Restoration progress `regions[id].bloom` is sim state; the render layer only animates Artisan's mask (8×8-tile texels).

## 7. Camera rig (D-041: Stardew-style top-down; supersedes the V-08 perspective diorama rig)
- **Default: `TopDownCameraRig`** (`src/render/topDownRig.ts`; numbers in `src/data/camera.ts`). Grid-aligned, **yaw 0**: map +x = screen right, map +z (south) = screen down, W/up = north = up the screen. **Orthographic, oblique (cabinet-style):** the ground is seen straight on, so a tile is a square on screen, and world height maps to screen-up at **k tiles per metre**: `screen_y = -(z - fz) + k·(y - fy)` (in tiles). **k = 1.0** (data; `?k=` overrides for tests): fronts of houses, characters and trees show at full height, like Stardew's sprites; 0.8 was compared (docs/reference/s4-camera) and reads flatter.
- **How it is built:** every point on a line along `(0, 1, k)` lands on the same pixel, so `(0, -1, -k)` is the view direction, nearer = larger `y + k·z` (further south draws in front), and a face is front-facing iff `n · (0, 1, k) > 0` (tops and south fronts; north faces are back faces and are culled). The ortho × shear matrix in a world-aligned view is the same image as an **orthographic camera pitched `atan(1/k)` (45° at k = 1) along that direction whose vertical extent is shrunk by `sin(pitch)`**. The rig builds exactly that: a three `OrthographicCamera` placed 60 m back along the view direction with a custom projection matrix (and its inverse kept in step). So three's frustum culling (`projectionMatrix × matrixWorldInverse`), `Raycaster`, shadow maps and view-space lighting/rim/ink all see the true view direction with no special cases. Pure maths in `cameraMath.ts` (`obliqueToNdc`, `obliqueFromNdc`, `obliqueDir`, `clampObliqueFocus`), unit-tested against the three camera.
- **Zoom = tiles visible across the screen width**, 3 steps, default = the middle one: phone landscape **11 / 15 / 20**, phone portrait **7 / 9 / 12**, desktop **15 / 20 / 26** at 1280 px wide (scaled with the window width, ×0.75–1.5, so a bigger window shows more, as in Stardew). +/- buttons, wheel and pinch step between them; rotating a phone switches the set and keeps the step.
- **Follow:** critically damped spring (ω 6/s), 0.35-tile deadzone, 0.5-tile look-ahead; the focus sits `k·(y + 0.5)` north of the feet so the body, not the feet, is centred (a player on a plateau stays centred). **Clamp:** after the spring, every frame, the focus is clamped so the visible rectangle of the sea plane (`WATER_Y`) stays inside the map rectangle: no void past the island edge; an axis the map cannot fill is centred. Zero allocation per frame. `hold` freezes the goal while a finger paints tiles.
- **Near/far:** fixed 1 / 150 around the 60 m camera distance (orthographic depth is linear; the 0.04 m soil lift resolves easily). Distance fog is pushed past the view in top-down (no depth haze on a flat view).
- **Shadows:** one directional light, `autoUpdate = false`, refit (4-corner ground rays, any camera) when the focus moves > 3 m or the zoom step changes, ≤ 4 Hz. The top-down sun comes from the **upper front-left** (`(-0.4, 1, 0.55)`), so south-facing fronts are lit and shadows fall back and to the right; the characters' ramp key light matches it.
- **Occlusion (R-04, Stardew-style):** whatever stands **south of the player and reaches over the player's screen footprint** fades: a prop is a cover if it is south of the player, overlaps in x (visual width from the manifest size × scale) and its top (`k·height` up the screen from its back edge) passes the player's feet (`coversPlayer`, re-tested every ¼ tile from a 7 × 10-tile `occ` window, no raycasts). Faded objects dither to ~35% inside a soft 2.25 m screen circle round the player and only in front of it (0 extra draws), and keep full shadows. The player silhouette (`GreaterDepth`, +1 draw) is drawn in the opaque pass after the scene and before the player's own meshes, so the player is never hidden and never darkens itself. The selected-tile ring is always on top (D-021).
- **Comparison rig (temporary):** the previous `IsoCameraRig` (perspective, yaw 45°, pitch 40°, FOV 22°, zoom on the short axis 9/12/16 phone, 14/20/28 desktop, its +x/+z occlusion stencil and its diagonal key mapping) stays behind **`?cam=iso`** and the Test menu toggle **"Camera: Stardew / Diorama"** for one comparison round; FOV/pitch flags and buttons apply only to it. It is removed once Sensei signs off D-041. Both rigs implement `CameraRig` (`cameraRig.ts`), which is all `s1App`/`main` use.
- **Atmosphere comes from IslaMaterial on every tier** (sky gradient, height fog, tinted shadows, rim/AO; §16). **Optional desktop-High post** lives in `render/post/` (three's `EffectComposer` with a tilt-shift pass and a soft bloom, from `three/addons`, **UNVERIFIED** size): it is `import()`ed only when `tier === 'high'` and the device is non-touch, after first playable, so it is in no phone code path or network request. Playwright (mobile viewport) asserts that no `post-*` chunk is requested; the CI size gate counts it outside the phone budget. Enabling it costs one offscreen target and 2–3 draws, which sit outside the 80-draw mobile budget and inside the desktop 16.7 ms gate. Auto-drop (§17) turns post off first. The look must read correctly with post off.

## 8. Collision and pathfinding
- **Player:** a circle of radius 0.3 m moving continuously at ~4 tiles/s (data). Collision is circle-vs-tile against `blocked` and object footprint AABBs, with axis-separated sliding. Height changes only on ramp tiles. No physics engine.
- **Tap/click-to-move:** 8-direction A* on the grid (no corner cutting past blocked diagonals), line-of-sight string-pulling, capped at 4k nodes. The same A* serves NPCs later (§20).
- **0.2 as built** (`src/systems/pathfind.ts`, `movement.ts`, `src/world/walk.ts`): integer octile costs (10/14), ties broken by f, h, then tile index; unreachable or blocked goals end at the nearest reachable tile; the body (r 0.3 m) is tested as its square footprint, axis-separated. Collision = terrain (no water/cliff) + manifest `collision` (`solid`/`trunk` block, `none` walks through). Until ramp tiles are authored, a 1 m step is walkable only where either tile is path or wood. Reach = the 8 neighbours on the same level.
- **Picking:** top-down (D-041): the exact inverse of the oblique projection gives the point under the tap on a plane above the tallest tile, then the grid is walked along the view direction `(0, -1, -k)` (Amanatides–Woo, `world/pick.ts`): the first tile whose top or south cliff front the ray meets wins (a tap on a cliff front picks the tile on top), then `occ` gives the object. The iso rig uses three's camera ray into the same grid walk. The tap test checks the grid pick against three's ray on the rendered terrain meshes. Touch assist: if the tapped tile has nothing actionable, take the nearest actionable neighbour within 0.5 tile of the tap point (tuned in S1/S3).

## 9. Interaction and auto-tool ("point at the thing")
1. **Point:** PC hover or WASD facing; touch-down on mobile. The target highlights (*highlight-before-commit*) with a verb label.
2. **Commit:** click, tap release or E sends `act(tile)`. If the target is out of reach, the sim queues `moveTo(adjacent) → act`. Hold repeats the action.
3. **Resolve:** `interaction.resolve(actor, tile, selectedSlot)` returns the first matching rule from `data/interactions.ts`. Rules have the shape (target kind + state [+ selected item]) → verb (+ the implied tool for animation). For example: tree → chop, dry crop → water, grass → till, tilled + seed selected → plant, ripe → harvest. **Till never applies to a planted tile.** The hotbar holds seeds, jars and items only, never tools. A selected jar routes to `useJar`, not `act`.
**HoldRelease (O6, input intent).** One "hold to let go" gesture for uncorking jars, unkeeping wendmills and the finale. Its own `input/` intent, distinct from tap (`act`) and from HoldRepeat (`act {hold:'repeat'}`, farm tiles only). The input layer owns a ~0.8 s progress ring (a DOM/SVG overlay; no sim state). Mapping: touch = press on the target and hold; mouse = hold the left button; keyboard = hold E. Moving more than ~0.3 tile (touch/mouse: a pointer drift over ~12 px) or releasing early cancels, and nothing reaches the sim. On completion it sends one `act {tile, hold:'release'}`, and the sim resolves it like any verb from `data/interactions.ts`. Accessibility: the setting `holdMode: 'hold' | 'toggle'`; toggle = one press starts the ring and a second press or a move cancels. The ring duration is data (`data/actions.ts`).
4. **Act:** each verb's timing lives in `data/actions.ts` as `{durationTicks, impactTick}`. The sim changes the tile **at `impactTick`**, so animation never drives gameplay (it stays deterministic and co-op-safe). Clips are authored to match those timings.

## 10. Time, calendar and seasons (V-02: "the year grows back")
- Game time is integer minutes. `calendar = {year, season, day, minute, released: SeasonId[]}`. The real-time rate derives from `dayLengthRealMin` (data; starts at 10; a pace setting scales it, D-022). **Day 1 starts at 15:00** (data). The clock pauses on modal UI, the Remember card and a hidden tab.
- **Hub calendar:** the hub (farm + settlement) is the only place where time moves. `released` starts as `['leanSpring']`: a distinct hub season id (the Lean Spring, one season, repeating; schema 1). Season length is data (`data/seasons.ts`). At the DailyTick, `day++`; past the last day the season becomes the next entry of `released` in canonical order (leanSpring, spring, summer, autumn, winter) and wraps with `year++`. A one-entry year simply repeats.
- **Per-region state:** `regions[id] = {bloom, heldSeason: SeasonId | null, released: boolean}`. A region with `released = false` is **held**: its effective season is always `heldSeason`. After release it follows the hub calendar. Selector `effectiveSeason(region)` is the only place this rule exists. Regions with `heldSeason = null` (WORLD decides which) always follow the calendar.
- **Releasing a season is a consequence of restoration, not a Command.** `data/restorations.ts` entries may carry `releases: RegionId`. When `restoration` completes one: emit `restorationCompleted`, then in the same step set `released = true`, insert `heldSeason` into `calendar.released` (canonical order, no duplicate; releasing `spring` removes `leanSpring`, so the Lean Spring becomes full spring at the next season change) and emit `seasonReleased {region, season, newToCalendar}`. The hub's current season does not jump: the new season enters when the current one ends, so crop and day state is never invalidated mid-season. `dbg {op:'releaseSeason'}` exists for tests.
- **Determinism:** the DailyTick order is fixed: (1) farming growth using the current tags and active effects (§12), (2) expire weather effects, (3) crop watered reset, (4) calendar advance, (5) restock. Regions and areas iterate in sorted-id order. Seasonal randomness uses `rng(seed, 'season', year, day, regionId)`; nothing reads the wall clock. The golden run includes one release.
- **Render consumption** (this contract is owned here; ART_DIRECTION §3 follows it): render never reads `calendar` to decide visuals; it reads `effectiveSeason(region)` through `render.sync` and `seasonReleased`. Per-region look is a **uniform table** `uSeason[8]` (grading, foliage hue shift, snow/leaf amount, fog tint) in `IslaMaterial`, indexed by an R8 **region-map DataTexture** (one texel per tile, sampled by world XZ for terrain and instanced props alike, so no per-instance attribute is needed). The border blend is a one-tile smoothstep. On `seasonReleased` render tweens that region's table row from the held look to the cycling look over ~2 s (the transformation moment). It does not rebuild chunks. Seasonal models (e.g. winter props) are separate assets; seasonal looks are grading, not extra atlases, in 0.3.
- **Footprints (O2):** at DailyTick step 4 (dawn) the sim picks the trail with `rng(seed,'footprints',day)`, from the village path to the hedge and back, ending at the keep (or the empty hollow once it is taken), and emits `footprintsLaid`. The trail is derived, so it is not saved; a load re-derives it from the day. Render owns **one `InstancedMesh` decal set** (≤24 flat quads, 0.03 m above ground, below the 0.04 m soil lift, `IslaMaterial`, no text) that replaces the previous day's instances. It draws from the ambient ≤6 bucket as **1 draw, with no new budget** (§17). The night walker is an NPC beat, not part of this.
- **Telltale vane (O3):** the target is data. A pure selector `compassTarget(state): {area, x, z}` derives it from `regions[*].released` plus the ordered target list in `data/compass.ts` (World Designer): uphill at the Stargarret at the start, the next held moment after each release, back to the Stargarret at the end. Render reads it through `render.sync` and eases the vane toward it; it never decides the target and nothing is saved.
- Lighting is a pure function `lighting(minute, effectiveSeason, weather)` with Artisan's LUT in `data/lighting.ts`; the sky uses the region the player stands in, blended on crossing. Cycling seasons, festivals and rain are **Won't for 0.3**; the data model and the held-edge look are in 0.3.
- `sleep` runs the **DailyTick**, then the canonical save, then `dayStarted`. **Remember card (R-08):** on `restorationCompleted` the clock pauses, render draws one tinted frame and stops the loop (a renderer still), and the DOM card shows ~3 lines of text. No new art, and no GPU cost while it is open.

## 11. Crop growth
- Crops are stored in a sparse `Map<tileIndex, CropState{crop, days, stage, watered, q?}>` per area. `CropDef` holds `stages[{atDay, model}]` (stage counts are data per crop; GAME_DESIGN owns them), a sell price, seeds and optional `advanceWhen?: TagExpr` and `bonusWhen?: TagExpr` (no `advanceWhen` = advance when watered).
- **DailyTick:** a tile counts as watered if `watered` or it has the effect tag `wet` (§12). If the crop's `advanceWhen` holds (Turnip: watered; Moonbean: night under open sky, no `covered` tag, no water needed), `days++`; if `bonusWhen` also holds (Moonbean: `frost`), `days += 2` in total (a multi-stage advance). The stage is then the last one with `atDay ≤ days`. Unwatered or unmet crops **pause; they never die** (R-08). Finally `watered = false`.
- **Tag query:** `soilTags(tile)` = static tags (terrain flags, authored frost-touched patches, tags of `effectiveSeason(region)`) OR active effect tags. Moonbean's `bonusWhen` is `frost`, never required: authored frost-touched soil near a held edge **or** a Jar of Rime gives the bonus, so it works without jars (V-04). `covered` (canopy, roof or awning) is a static tag that blocks Moonbean's `advanceWhen`. Any randomness uses `rng(seed, 'crop', day, tileIndex)`, a hash stream that does not depend on iteration order.
- **View:** one `InstancedMesh` per (crop, stage) per chunk. Crop models are procedural (Artisan). 0.3 ships Turnip; Moonbean is a Should.

## 12. Weather jars (V-03)
- **Data** (`data/jars.ts`): `JarDef {id, weatherType, area: 3|5, tags: TagBit[], tint, emitter?: EmitterId, since: BuildId}`. A jar is an item (`category: 'jar'`, `stackMax: 2`: same-weather filled jars stack ×2, GAME_DESIGN) whose instance carries `meta: {weatherType, charge, source: RegionId}`. `charge` = uses left (prototype: 1); `source` is the region whose held weather filled it. Filling is an interaction rule: jar selected + tile flagged `weatherSource` → `charge = max`, `source = region`, allowed once per jar per day per fill spot (`fillSpots[id].usedDay`, save §14).
- **`useJar {slot, tile}`:** validated (jar with `charge > 0`, tile in the current area, outdoors, in reach, else `moveTo` first; ≤3 active effects, GAME_DESIGN; 8 per area stays as a defensive cap). The sim decrements `charge` and appends `WeatherEffect {id, type, area, cx, cz, half: 1|2, expiresDay: calendar day}`. The footprint is clamped to the area and **never exceeds 5×5**. The sim sets bits in a derived per-area `fx: Uint8Array` (tag bitmask per tile; a newer effect clears the older effect's bits on overlapping tiles: one weather per tile) and emits `weatherEffectStarted`.
- **Expiry:** effects last until **end of day**: DailyTick step 2 removes every effect with `expiresDay ≤ today`, rebuilds `fx` and emits `weatherEffectEnded`. Day-end by force (late bedtime) goes through the same tick, so expiry is deterministic.
- **Rules query one function:** `fx.has(area, tileIndex, tag)` (and `soilTags`, §11). Farming, interactions and later creature or puzzle rules use it and never read effect lists. Examples: rain → `wet` (counts as watered); frost → `frost` (Moonbean `bonusWhen`); warm haze → `dry` (a path puzzle flag); mist → `mist` (a creature condition). New rules add data, not code paths.
- **Render:** a small R8 **fx DataTexture** (same dimensions as the region map) holds the tag bits; `IslaMaterial` tints tiles from a `uFxTable[type]` row (0 extra draws). `render/fxLayer` owns **at most one pooled emitter** (1 draw, from the ambient ≤6 bucket); the newest effect gets it, others are tint-only. On `weatherEffectEnded` the tint fades over ~1 s. No full-screen effect, no post. S1 measures the emitter cost (§22).
- **Save:** `areas[id].effects: WeatherEffect[]` (the derived `fx` is rebuilt on load); jar `meta` rides in the inventory. A save made mid-day restores live effects.
- **Tint-only jar (D7):** the jar is never removed. If the emitter is cut, `JarDef.emitter` is left undefined: the `fx` tags, `uFxTable` tint and the whole jar flow work unchanged (~3 h, no code path forks). Natural frost beds are 2 authored tiles carrying the static `frost` tag (§11).
- **Limit:** at most one new `JarDef.since` per build after 0.3; `content:validate` fails if two jar types share a `since`. Cut order: the jar prototype goes first if S1/G1 shows an overrun (D-020).

## 13. Inventory and item data
- **ItemDef** (`data/items.ts`, `satisfies Record<ItemId, ItemDef>`): `id` (a stable string such as `seed.turnip`), category, stackMax, sellPrice, tags, icon, `model?`.
- **Instance:** `{id, qty, q?, meta?}`. An inventory is a fixed slot array; the hotbar is slots 0…N-1. Sell box, shop stock and later chests use the same `Inventory` type. Money is integer coins and is off the HUD (inventory and shop screens only). Restoration never costs coins. **Ids are stable strings, never array indices.** A removed item gets a migration mapping, not a silent drop.

## 14. Save format
```ts
SaveFile {
  format: 'isla-save'; schema: number; build: { version; sha }; createdAt; savedAt; playtimeSec;
  seed: number; calendar: { year; season; day; minute; released: SeasonId[] }; coins: number;
  players: Record<PlayerId, PlayerState>;          // a map from day one (co-op seam)
  inventories: Record<InventoryId, Inventory>;     // jar charge/source in item meta
  areas: Record<AreaId, { contentRev: number; flags: RLEb64; terrainOverrides?: RLEb64;
                          removed: Uid[]; placed: PlacedObject[]; crops: Record<number, CropState>;
                          effects: WeatherEffect[]; fillSpots: Record<FillSpotId, { usedDay: number }> }>;
  restorations: Record<RestorationId, { delivered: Record<ItemId, number>; done: boolean }>;
  regions: Record<RegionId, { bloom: number; heldSeason: SeasonId | null; released: boolean }>;
  flags: Record<string, boolean | number>;         // mystery, hints, cards seen
  almanac: { day: number; type: AlmanacType; ref: string }[];  // O4, append-only, schema 1
  npcs?: Record<NpcId, NpcState>;                  // Phase 4; absent before then (§20)
}
```
- **Diff on the authored world, not a snapshot.** New authored content appears in old saves. Player-removed objects are tracked by `uid`. If a new authored object lands on a player-occupied tile, the player wins, and the conflict is logged. A `removed` uid that no longer exists is ignored.
- **Season and effects are in schema 1**, so 0.3 needs no migration for them. `heldSeason` is the authored default, copied into the save so a later content edit cannot flip a released region back. On load, `calendar.released` is validated against the regions (a `released` region whose season is missing from the list is repaired and logged).
- **Almanac (O4):** `systems/almanac` runs inside the sim step, reads the step's Events (`restorationCompleted`, `seasonReleased`, `cropChanged`, `itemsChanged` etc.) and appends `{day, type, ref}` (`ref` = a stable id such as an ItemId or RegionId; text lives in content). Milestone types (~20, firsts only) are listed in GAME_DESIGN; each type fires once unless GAME_DESIGN says otherwise. Hard cap **200 entries** (about 6 KB JSON; a firsts log stays far below it); past the cap new entries are dropped and logged, never old ones. It is never edited or removed. Migration: a save without `almanac` loads as `[]` (schema 1 ships with it, so no migration yet); later types only add `type` strings, the UI skips unknown ones, and the log is never rewritten.
- **Schema + migrations:** `migrations[n]: S_n → S_{n+1}` run in sequence on load. One fixture per schema version (`tests/fixtures/saves/`) and a test per migration; migrations are never deleted. A save with `schema > current` opens **read-only and is never overwritten**.
- **Storage:** IndexedDB `isla/slots` (`localStorage` only for settings and last slot). One readwrite transaction rotates `current → bak0 → bak1 → bak2` and writes the new `current`: atomic, with **3 rolling backups**. Every write is validated first (serialize → parse → shape check). `navigator.locks` keeps one writer; a second tab opens read-only (BroadcastChannel).
- **When (V-10):** canonical save **on sleep, on `restorationCompleted` and on area change**. A **suspend snapshot** on `pagehide` / `visibilitychange: hidden`, resumable once, cleared by the next canonical save. Saves run between sim steps.
- **Durability:** `navigator.storage.persist()` is requested after the first sleep and its result goes into bug reports (Safari behaviour **UNVERIFIED**, S1). **Export/import** `isla-<slot>-<date>.islasave` (plain JSON); import rejects unknown keys and `__proto__`, migrates, and refuses newer schemas. In in-app browsers (Messenger, Discord) a banner says "open in Safari/Chrome to keep your save".

## 15. Asset pipeline (R-06: one pipeline; Architect owns the code, Artisan owns the remaster data)
Measured by the Chief Architect: 677 GLBs = 25.5 MB. Embedded images = 18.3 MB, but only 52 are unique (4.0 MB), so 14.3 MB is duplication.
1. `assets:scan`: write a catalog of every raw GLB (pack, bbox, tris, primitives, anims, image hashes) and regenerate the contact sheets.
2. **Curate** (`content/assets.curation.ts`, human-edited): a clean `id`, `src`, `scale?`, pivot, `footprint?`, `collision: solid|none|trunk`, tags, `occluder`, `castsShadow`, `swayAmp`, `emissiveMask?`, `seasons?`, `approved?` (casino props only, below). Raw names and typos never leave this file.
3. **Strip + hash-dedupe images.** Dedupe by content hash, not by pack, because some packs carry several images.
4. **Remaster** (`assets:atlas`): apply Artisan's `content/atlas-remaster.ts` (HSV targets, swatch recolours, variants, emissive masks) and write `atlas.<variant>.webp`. First-load atlases total ≤0.6 MB.
5. **Bake scale and pivot into the vertices** (scale rule: 1 u = 1 m = 1 tile, **never scale in scene code**, D-008). Pivot = footprint bottom-centre; footprint defaults to `ceil(scaled bbox.xz)`; `swayAmp` × height weight → `_SWAY` vertex attribute.
6. **Bundle per pack:** one GLB per pack with the curated models as named nodes, so ~11 requests instead of hundreds.
7. **Compress with Draco** (the default; R-09). The decoder is self-hosted in `public/decoders/draco/` and decodes in a Worker. S1 also measures Meshopt; switching is one flag.
8. **Emit the manifest** `src/data/asset-manifest.json`: `{ schema, packs: {pack: {bundle, atlases[{variant, hash, bytes}], licence: string | null, sourceUrl, attribution: string | null, attributionRequired: boolean}}, models: {id: {pack, node, footprint:[w,d], collision, tags, occluder, castsShadow, tris, anims[]}} }`. `licence` is an SPDX id or a named licence from the **ledger**: the machine-readable table in `LICENSES.md` (source URL + licence per pack). `tools/licences` reads the ledger and writes `licence`, `sourceUrl` and `attribution` into the manifest and `src/data/credits.json`; nobody edits them by hand.
9. `content:validate` (CI) fails on: a missing referenced id; overlapping footprints; a quarantined asset; a banned name (`fall-guys`, `cardboard`) anywhere in `dist/`; two jar types with the same `since`; or a **public-channel build** containing a pack with `licence: null`/`unknown`, an `attributionRequired` pack with empty `attribution`, or a pack missing from `credits.json`.
   **Quarantine (V-09):** the cardboard pack and the "fall-guys" name never ship, whatever their licence (logos/trademark). Casino money and slot machines, street vehicles/signs, construction power tools/container and castle weapons/siege stay out. Casino **dice, cards and the fortune wheel** are allowed only through curation with `approved: true` (the owner's sign-off, recorded in DECISIONS.md); validate fails on a shipped casino-tagged model without it. The noel pack is core (winter region).

## 16. IslaMaterial integration point (Artisan owns the content; Architect reviews)
- `render/materials/IslaMaterial.ts` exports `createIslaMaterial({atlas, variant, defines})`. This is **the only way a mesh gets a material**. `AssetLibrary`, terrain, crops and actors all call it, and there is one instance per atlas and variant.
- **Custom shaders, ≤4 total:** IslaMaterial (props; terrain via `#define TERRAIN`; crops; skinned characters; dither), water, sky, and one unlit silhouette/rim pass. No post-processing on phones.
- **Contract:** shared uniform objects (time, grading, wind, bloom, `uSeason[8]`, `uFxTable`, region-map and fx textures; §10, §12) referenced by every instance (O(1) updates). Tier features are `#define`s; every permutation (static/instanced/batched/skinned × sway × dither) is listed and **pre-compiled with `renderer.compileAsync` behind the loading screen**. A custom depth material carries sway and ignores fade. A typed `IslaMaterialParams` + one GLSL chunk per feature keeps a WebGPU port local.
- **Characters:** one `ActorView` (`SkinnedMesh` + `AnimationMixer`) for both the procedural chibi and the CC0 fallback. ≤16 bones with tool sockets; mixers tick only on screen; **≤8 animated actors** (R-07). The sim exposes only `{pos, facing, action, actionStartTick}`.

## 17. Performance budget (V-10 canonical numbers) and how we measure it
| Budget | Target | Hard cap |
|---|---|---|
| Draw calls (shadow pass included) | ≤80 | ≤150 |
| Visible triangles | ≤150k | — |
| First download (gz) | ≤5 MB (JS ≤450 KB) | **5 MB** (CI fails) |
| Time to playable | ~5 s on 4G | **10 s** |
| Frame time p95 | desktop ≤16.7 ms; mid phone ≤33 ms (≥30 fps) | low Android ≤40 ms (floor) |
| DPR / shadows | cap 1.5 on phones; 2.0 allowed on desktop High; one shadow map (1024 Mid, 2048 High, off Low) | — |
| JS heap | ≤150 MB | 250 MB |

- **Draw-call sub-budget at Mid** (≈73 total): terrain 6, static props ~18, grass + crops ~10, ambient ≤6 (jar emitter, footprint decals 1, birds, drifting leaves), water + sky 2, actors + silhouette 8, ring/rim 3, shadow casters ~20. Any new effect must name the bucket it draws from. Desktop post (§7) is outside this table.
- **Quality tiers** (Low/Mid/High) are auto-picked from the first **5 s** of frame times and can be overridden in settings. Low means no shadows, DPR 1 and half grass. **Auto-drop (D-022):** if the rolling 5 s p95 stays above the current tier's cap, drop one step (post, then shadows, then grass density, then DPR), at most once per 30 s, never auto-raise; thresholds tuned in S1. Grass density drops before draw calls rise.
- **Measured by:** **`?bench`** (scripted 30 s camera path over the densest spot → p50/p95/p99 frame time + `renderer.info` per labelled bucket, JSON + copy-to-clipboard); the live debug overlay; the **CI size gate** (fail if main JS > 450 KB gz or initial assets > 5 MB); Playwright load-to-ready trend (not gating). **Reference devices:** one mid Android phone, one iPhone (Safari), one low-end Android, one laptop iGPU. **No build goes to a public link while low-device `?bench` p95 > 40 ms.**

## 18. Dev workflow and deployment (V-09)
- **Repo/CI:** private GitHub repo; Actions runs `typecheck → lint → vitest → content:validate → build → size gate → banned-name grep → Playwright smoke`.
- **Hosting:** Vercel Hobby, plain static `dist/` (nothing Vercel-specific, so moving is trivial). **Channels:** `main` → stable, `beta` branch → beta (both **public channels**), PR previews → dev. Separate origins mean separate saves; export/import bridges them. **A public link is allowed.** The owner first shares it with chosen testers, then widens it; `beta` serves `X-Robots-Tag: noindex` until the owner promotes it.
- **Licence gate:** `LICENSES.md` records the source URL and licence of every shipped pack (ledger → manifest, §15). Public-channel builds fail CI if any shipped pack lacks a recorded licence; dev previews tolerate `unknown`. Open-source does not mean attribution-free, so the next rule applies to every public build.
- **Credits screen (required):** `ui/Credits` renders `src/data/credits.json` (pack, author, licence, link, attribution text), reachable from the title screen and the pause menu, and also lists engine and tool credits. The build fails if a shipped pack is missing from it. Raw asset files are never served except as the processed bundles.
- **Build stamp:** `version + sha + date` is injected via Vite `define`. It shows on the title screen and pause menu, and goes into saves and reports. `/version.json` is polled on focus and shows a "New version, reload" prompt.
- **In-game bug report** (pause menu; F8) downloads `isla-bug-<sha>-<time>.json` + "Copy summary": build stamp, user agent, GPU string, screen/DPR, tier, `storage.persist` result, last 200 log lines, last 200 Command envelopes, current save JSON, screenshot (`toBlob` straight after a render), the player's note. No server, no personal data. `window.onerror` / `unhandledrejection` offer a pre-filled report.
- **Keep a moment (O5, 0.3.1; Could in 0.3):** reuses the bug-report screenshot path. "Bottle this view" pauses the clock, renders one frame (the HUD is a DOM overlay, so the canvas has no HUD; `toBlob` is called straight after the render), composites the frame (title, "Brimble", day) on an offscreen 2D canvas capped at 1280 px on the long edge, and saves the PNG with `idb-keyval` in a **separate store** `isla/postcards` (not in the save and not in `.islasave`, so it is the same across slots). Max **12**; the 13th replaces the oldest. The cottage shelf reads the list. Web Share (`navigator.canShare({files})`) is offered if present; otherwise a download link. Nothing is uploaded. The code is a lazy `import()` chunk (`render/capture`, outside the 450 KB JS gate), loaded on first use. Cost: one extra render plus a PNG encode, a one-off hitch of roughly 100-250 ms on a phone (**UNVERIFIED**, checked in S3), with the sim paused; 12 postcards is about 6-12 MB of IndexedDB.
- **WebGL context loss:** the game pauses and shows "Restoring…", then rebuilds every view from sim state. Nothing is lost, thanks to the sim/render split. **Debug overlay** (`?debug`, backtick, or triple-tap top-left; lazy): perf panel, tile/object info under the pointer, grid/footprint/collision/chunk wireframes, time controls (pause, ×10, next day), give item/jar, release season, teleport, tier/camera/occlusion/post toggles.

## 19. Test hooks
- **`window.__isla`** (present in **dev/test builds only**; removed from prod by `define`): `ready: Promise`, `dispatch(cmd)`, `step(n)`, `state()` (frozen copy), `hash()`, `loadSave(json)`, `exportSave()`. **URL flags (dev/test builds only):** `?seed=`, `?cam=iso` (+ `&fov=` `&pitch=`, iso only) and `?k=` (D-041 comparison round; these two also work in prod), `?zoom=0..2`, `?tier=`, `?mat=isla|std`, `?occ=off|sil|both`, `?codec=` (S1), `?bench`, `?debug`, `?editor`. `?bench` and `?tier=` also work in prod for bug reports.
- **Unit (Vitest, Node):** command validation; inventory stacking; the interaction table (till never touches a planted tile); crop pause/growth, including Moonbean `advanceWhen`/`bonusWhen` with a static frost patch, with a frost jar and under a `covered` tile; clock rollover and Day-1 15:00; calendar cycling with 1 then 2 released seasons; `seasonReleased` idempotence; `useJar` footprint ≤5×5, expiry at the DailyTick, newer effect replaces older on overlap; A* and collision (diagonals, terraces); restoration delivery; save round-trip + every migration against its fixture; content cross-references; **golden run** (fixed seed + scripted Commands for 7 days incl. one jar and one season release → state-hash snapshot).
- **Playwright smoke** (chromium + webkit, desktop + mobile viewport): boot to `ready` with no console errors; till → plant → water → sleep → harvest via `dispatch`; save → reload → load and assert equal state; mobile viewport requests no `post-*` chunk; Credits lists every manifest pack; a screenshot artifact (not gating).

## 20. Inhabitants seam (V-05; Phase 4, interfaces only)
Nothing here is built before Phase 4. The 0.3 architecture only reserves the seams: `actor: PlayerId` becomes `ActorId`, `npcs?` is an optional save key, and A* is reusable. Plan: 4–6 core inhabitants, **≤8 animated actors on screen** (the rest are culled or static).

```ts
interface NpcDef { id: NpcId; home: RegionId; routine: RoutineId; friendship: TrackId; arc: ArcBeat[]; model: ActorKit }
interface Routine { slots: { from: number; to: number; where: TileRef | AnchorId; doing: Activity; when?: TagExpr }[] }
placeAt(npc: NpcId, minute: number, day: number, state: ReadonlyState): { area: AreaId; tile: TileRef; doing: Activity }  // pure
type NpcState = { friendship: number; beats: Record<BeatId, boolean>; lastTalkDay: number }
```

| Module | Responsibility | Plugs into |
|---|---|---|
| `data/inhabitants.ts`, `data/routines.ts` | defs, routines, arc beats, dialogue trees (content, not code) | `content:validate` cross-refs |
| `systems/schedule` | pure `placeAt` from time, season and flags; on-screen NPCs path with the existing A*, off-screen ones just teleport to the slot (no off-screen simulation) | clock, pathfind, `ActorView` |
| `systems/friendship` | points from `talk`/`give`, thresholds set arc-beat flags; no romance | `flags`, `save.npcs` |
| `systems/dialogue` | resolves a node from flags and friendship; text lives in content | `ui/` dialogue box via Events |

New Commands `talk {npc}` and `give {npc, slot}`; new Events `friendshipChanged`, `arcBeatUnlocked`. Routines may test `effectiveSeason` and weather tags, so an NPC can react to a released season or a jar.

## 21. ADRs (all Status: Proposed)
| ADR | Title |
|---|---|
| ADR-001 | Engine: three.js 0.187 + TypeScript strict + Vite, WebGLRenderer |
| ADR-002 | Three.js-free sim core: Commands in, Events out, seeded RNG, fixed 60 Hz step |
| ADR-003 | 1 m tile grid, 1 m height levels, 16×16 render chunks, areas as scenes, in-house collision + A* |
| ADR-004 | Camera rig: ~~perspective default (V-08)~~ superseded by D-041: Stardew-style top-down, orthographic oblique (k = 1), grid-aligned |
| ADR-005 | Occlusion: player silhouette + per-instance dither; top-down cover test (D-041) |
| ADR-006 | DOM overlay UI with Preact + signals |
| ADR-007 | Asset pipeline: gltf-transform, hash dedupe, remaster stage, per-pack bundles, Draco self-hosted |
| ADR-008 | IslaMaterial as the single material factory; ≤4 custom shaders; no phone post-processing; optional lazy desktop-High post chunk |
| ADR-009 | Characters: one skinned ActorView; action timing in data, never in animation |
| ADR-010 | Save: diff on the authored world, schema + migrations, IndexedDB + backups + export + suspend snapshot; saves on sleep, restoration and area change |
| ADR-011 | Authoring: PNG-map bootstrap, then an in-game editor (dev-only write path) |
| ADR-012 | Hosting and channels on Vercel Hobby; public link allowed; licence ledger gate and Credits screen |
| ADR-013 | Performance budget and measurement: `?bench`, labelled buckets, CI size gate, auto-drop |
| ADR-014 | Season model: hub calendar with a released-seasons list, per-region held state, `seasonReleased` Event, region-map + uniform-table rendering |
| ADR-015 | Weather jars as per-tile timed effects: `useJar` Command, `fx` tag mask, one emitter, one new jar type per build |
| ADR-016 | Licence manifest: ledger-driven `licence`/`attribution` per pack, `credits.json`, casino curation approval flag |
| ADR-017 | Inhabitants seam: pure schedule function, friendship and dialogue systems (Phase 4) |
| ADR-018 | v4 additions: save-borne Almanac log, held pocket as a region-map value, HoldRelease intent, lazy postcard capture, dawn footprint decals, data-driven vane target |

## 22. Phase 2 spike S1: technical plan (gate G0, end of week 2; R-09)
**Goal:** prove the render and performance path on the **full 80×64 greybox** with the **perspective** camera, on iPhone Safari and a low-end Android, before any feature work.

**What gets built** (throwaway quality is fine, except the pipeline and the camera rig, which are kept):
1. **Pipeline-lite:** scan → curate ~30 models → strip/dedupe → bake → bundle → Draco/Meshopt → manifest (incl. ledger fields). The remaster runs only if Artisan's recipe is ready; otherwise it passes images through unchanged.
2. **Terrain + dressing:** a PNG-map loader (R = terrain, G = height, B = region), a chunk mesher (top faces + cliff skirts, 3 levels) and a water plane for the whole 80×64, plus a densest-grove block and a house block from JSON.
3. **Camera:** `IsoCameraRig`, perspective default (35° and 40° pitch; screenshot set at FOV 20/25/30°, D4), 3 zoom steps, follow, shadow refit, picking + highlight. The ortho switch is implemented only if a gate fails.
4. **Occlusion:** silhouette + dither. **IslaMaterial v0** (Artisan) vs `MeshStandardMaterial`, with permutations pre-compiled.
5. **Held-edge tint test:** two regions in the greybox, a region-map texture + `uSeason` table, a one-tile border blend and a fog edge, then a scripted 4 s "release" tween (the Exhale, ART_DIRECTION §3.3).
6. **Jar emitter cost test:** the fx texture tint on a 5×5 patch plus one pooled emitter, started and expired by the sim stub.
7. **Actors:** a capsule player plus 7 skinned clones on looping clips. **Debug overlay + `?bench`.**

| Check (S1) | Pass gate |
|---|---|
| Frame time at Mid | mid phone p95 ≤33 ms; low Android ≤40 ms; desktop ≤16.7 ms; iPhone Safari recorded |
| Draw calls / triangles | ≤80 at Mid (≤150 on any tier), per labelled bucket; ≤150k tris |
| Download / time to playable | ≤5 MB gz; ~5 s on throttled 4G **and** one real phone on mobile data; 10 s hard cap |
| Perspective + tap accuracy | 200 scripted taps on terrace edges and near the screen edge: 0 mis-picks at pitch 40° (and 35°). If perspective fails, build the ortho switch and re-run |
| Held-edge tint | 0 extra draws; ≤0.3 ms GPU on the low device; no visible seam at the border; the release tween does not rebuild chunks |
| Jar emitter | tint + 1 emitter stay inside the ambient ≤6 draws; ≤0.5 ms on the low device; effect start/expiry causes no hitch >50 ms. If it fails, the jar is tint-only or cut (D-020) |
| Occlusion | player never fully hidden (frames sampled every 250 ms); occlusion CPU ≤0.2 ms; dither GPU <0.5 ms mid phone; draw calls unchanged while fading |
| Shaders / tiers | first-frame hitch ≤50 ms after loading; program count logged; IslaMaterial not slower than Standard; tier picked within 5 s and a forced slowdown triggers one auto-drop step |
| Actors | 8 actors, mixer + skinning ≤1 ms CPU on the low device |
| Stability | 10 min on iPhone Safari with no reload or context loss; heap ≤150 MB; forced `WEBGL_lose_context` recovers |
| Codec / storage | Draco vs Meshopt bytes and decode ms logged (finalizes ADR-007); `storage.persist()` result and IndexedDB round-trip on each device |

**Outputs:** bench JSON per device, the labelled screenshot set, and a one-page report to the Chief Architect (camera confirmed or fallback logged in DECISIONS.md). **If a check fails:** over 80 draws → per-feature cost report, the owner chooses cuts (no silent cuts) · dither misses its gate → silhouette only (R-04) · iPhone reloads → lower default tier, shadows off on Low, smaller textures · mis-picks → larger touch assist, then ortho · tint/emitter over budget → cut the jar emitter first.

**Timebox:** ~16 h; G0 may slip one week. If it overruns, cut in this order: dither, the codec comparison, then the skinned clones (moved to S2).
