# Architect Position — Isla technical architecture (Round 1)

Author: Architect (Technical Architect / Gameplay Engineer lens) · Session isla-phase1-20261127-0042 · 2026-11-27
Status: **RECOMMENDED**. Nothing here is accepted until Sensei approves (CLAUDE.md: platform and major architecture go to Sensei). ADRs below are all *Proposed*.
Tags used: CONFIRMED · DERIVED · RECOMMENDED · ASSUMPTION · OPEN DECISION.

---

## Core recommendation

Build Isla on **three.js (WebGLRenderer, pinned r186) + TypeScript strict + Vite**, split into a **three.js-free simulation core** (plain serializable state, changed only through Commands, seeded RNG, daily tick) and a **render/UI layer that only projects that state**. The world is a **1 m tile grid with 16×16 render chunks**, each area loaded as its own scene. An **asset pipeline** strips the duplicated atlases and bundles each pack, and an **in-game editor mode** handles level authoring.

## Key argument

The web is the *only* target (D-001), so the two numbers that decide the engine are **download size** and **mid-range phone frame time**. three.js wins both by a wide margin over Godot and Unity web exports, which ship multi-megabyte WASM runtimes before a single tree loads. Sensei already ships three.js + TS + Vite (Pocket World), so the learning cost is close to zero. three.js's one real weakness is that it has no level editor. The assets make that cheap to fix: 96% of the 534 in-scope models are **one mesh, one primitive, one material, one per-pack atlas** (measured). The whole in-scope library is therefore ~11 textures, and the island can render in a few dozen draw calls if we batch by pack. A grid editor built inside the game reuses the same renderer, footprints and collision data, and doubles as the debug tool. The most important architectural decision is not the engine but the **sim/render split with a Command boundary**. One seam buys four things Sensei explicitly wants: unit-testable systems, versioned saves that survive his constant island edits, bug reports that carry a reproducible save + command log, and a non-blocked co-op path (the same TS sim can later run on a host peer or a Node server). The prototype mixes content, scene building, game state and persistence in one `World` class. That is fine for a toy and fatal for a farming sim, so we keep its *techniques* and drop its *shape*.

## Risks if ignored

- **Structural / data.** If game state lives on three.js objects (as in Pocket World's `World`), saves, tests and co-op each become a rewrite later. Saves that snapshot the whole map will break or freeze old content every time Sensei edits the island, and friends will lose progress mid-playtest. Without schema versions and migrations, every save-format change is a wipe.
- **Performance / load.** Loading the raw packs means hundreds of requests, ~10 MB of duplicated JPEG atlases, and ~500 separate materials (`GLTFLoader` creates one per file). The result is draw-call explosion and texture duplication on phones, and the "cozy" game stutters on exactly the devices friends use.
- **Integration / platform.** iOS Safari can evict script-written storage for sites that aren't visited or installed, and mobile browsers discard background tabs. Without IndexedDB + `storage.persist()` + export/import + a suspend-save on `pagehide`, phone players lose saves for reasons that look like our bugs.

## Dependencies on other domains

| From | I need | Why it changes architecture |
|---|---|---|
| **Artisan** (art/graphics) | Ortho vs low-FOV perspective, pitch angle, zoom steps; shading model (toon/soft-lambert override); shadow style; how crops and characters are made (procedural vs generated rigged GLB) | Sets the camera rig, shadow budget, custom-shader count (WebGPU migration cost), and whether we need `SkinnedMesh` + `AnimationMixer` |
| **Advocate** (game design/UX) | Touch scheme (tap-to-move vs virtual stick vs both); tool targeting rule (facing tile vs tapped tile); real-time day length; whether a suspend-save is acceptable (save-scumming); list of UI screens | Decides input → intent mapping, pathfinding needs, clock ratio, save policy, UI framework weight |
| **World Designer** | Island size in tiles, list of areas (outdoor, interiors, ruins/caves), height-level count | Chunk counts, whether streaming is ever needed (threshold: outdoor > 256×256 tiles), area bundle splits |
| **Strategist** | Where the editor lands in Phase 2 vs 3; whether the PNG-map bootstrap is acceptable for the first playable | Order of the pipeline work |
| **Skeptic** | Reference devices for the perf gate (Sensei's phone + one low-end Android + one iPhone); which failure modes block a friend build | Perf budget enforcement and smoke-test coverage |
| **Chief Architect** | Approve a small amendment to the CLAUDE.md `src/` convention (adds `render/`, `save/`, `input/` and a three.js-free rule for `world/` and `systems/`) | Enforceable module boundary |

---

# Appendix — Full architecture

## A0. Context briefing: Pocket World prototype (codebase-context skill)

Reference only. Read, not executed.

**Tech stack (CONFIRMED from package.json / tsconfig / vite.config)**
- three `^0.180.0`, @types/three `^0.180.0`, TypeScript `^5.9.2` (strict, `noUnused*`, ES2022, `moduleResolution: Bundler`), Vite `^7.1.9`, Node 20.19+.
- No backend, no auth, no DB. Persistence: `localStorage` key `little-elsewhere-discoveries`. Hosting: Vercel static (README). External: Google Fonts CSS (no auth).

**Directory structure**
```
pocket-world/
  index.html          # all HUD/panel markup lives here (DOM overlay)
  src/main.ts         # boot + WebGL-unsupported fallback
  src/game/Game.ts    # renderer, lights, raycast picking, input routing, day/night, rAF loop (god class)
  src/game/CameraRig.ts # pointer/pinch/wheel, tap-vs-drag, eased orbit + focus
  src/world/World.ts  # content table PLACES + scene population + discovery state + localStorage + per-frame animation
  src/world/Models.ts # procedural makeX(): Group factories (character, trees, props)
  src/world/Planet.ts # displaced sphere terrain
  src/ui/UI.ts        # DOM HUD; talks to the game via a UIActions callback interface
  src/utils/math.ts   # seeded mulberry32, sphere-surface helpers, mat() helper
```

**Patterns**
- Single imperative loop in `Game.animate`. Delta clamped to 60 ms. Visibility change resets the delta.
- Rendering and state are entangled: `World` builds meshes *and* owns `discovered` *and* persists it.
- UI is a DOM overlay with an intent interface (`UIActions`). **Good: keep this shape.**
- Input: unified Pointer Events, 5 px tap-vs-drag threshold, two-pointer pinch, wheel zoom, keyboard.
- Picking: raycast against invisible enlarged hit volumes (large tap targets). **Good idea, kept as tile-based picking.**
- Perf: `InstancedMesh` for flowers/shrubs, shared geometry/material, DPR cap (1.35 phone / 1.7 desktop), bounded 1024² shadow map.

**Data model**
| Entity | Key fields | Relationships |
|---|---|---|
| Place (static content) | id, title, subtitle, description, icon, lat, lon, action, color | referenced by id from the discovered set and hit zones (`userData.placeId`) |
| Discovery state | `Set<string>` of Place ids | serialized as a JSON array, no version field |

**Conventions**
1. PascalCase classes per system (`Game`, `World`, `CameraRig`, `UI`). Factories are `makeThing(): THREE.Group`.
2. Seeded determinism via `mulberry32(20261029)` for world population.
3. Storage wrapped in `try/catch` so the game still plays without storage.
4. Content tables are TS constants at the top of a module (`PLACES`), not in logic. Good, but co-located with scene code.

**Infrastructure constraints**: static hosting only. Google Fonts is a third-party request (privacy + offline cost; self-host fonts in Isla).

**Integration points**: Google Fonts (no auth); Vercel (git integration).

**Warnings / tech debt that affect Isla**
- `PCFSoftShadowMap` (used in `Game.ts`) was removed in three r186 (use `PCFShadowMap`). The prototype won't upgrade cleanly. The candy shaders target r186. **Pin r186 and port, don't copy.**
- Per-frame allocations (`new THREE.Vector3()` in `CameraRig.update`, `.clone()` in picking) cause GC hitches on phones. Isla rule: no allocation in per-frame paths.
- Save has no version, no migration, no slot, no export.
- No tests, no lint, no dispose/teardown (scene switching would leak).
- Spherical-planet math is not reusable (Isla is a flat grid).
- **Reuse:** pointer/pinch/tap logic, delta clamp + visibility handling, instancing pattern, DPR capping, WebGL-unsupported fallback, DOM UI + intent interface, seeded RNG, loading screen.

---

## A1. Engine comparison (technology-radar skill)

**Current status, checked 2026-11-27:**
- three.js latest GitHub release r186 (24 Sep); a third-party changelog reports r187 (30 Oct 2026). `WebGPURenderer` with automatic WebGL 2 fallback exists, but WebGPU is "not always faster". Breaking changes land every release, and deprecations last ~10 releases.
- Babylon.js 9.0 announced 26 Mar 2026 (Frame Graph v1, new inspector, node editors).
- PlayCanvas engine v2.20. Editor: Free plan has 1 GB storage and public projects; private projects are highlighted on Personal at $15/mo.
- Godot 4.6 stable. Web export needs WebGL 2 + WASM. **C# web export is still not available** (draft PR, no date as of Apr 2026).
- Unity 6.x Web lists iOS Safari 15+ and Android Chrome 58+ as supported mobile browsers.

**Weighted matrix (1–5; weight in brackets; max 85)**

| Criterion | three.js + TS + Vite | Babylon.js 9 | PlayCanvas (engine 2.x + Editor) | Godot 4.6 web export | Unity 6 Web |
|---|---|---|---|---|---|
| .glb / Draco [×1] | 5 (`DRACOLoader`; also Meshopt) | 5 | 5 | 2 (DERIVED, verify: importer lacks Draco; decompress at build time) | 3 (via glTFast package) |
| Phone performance [×3] | 4 (thin; you control every draw call) | 4 | 5 (mobile-first engine) | 2 (WASM, Compatibility renderer, iOS quirks) | 2 |
| Load size [×3] | 5 (~0.2 MB gz core) | 3 (larger core even tree-shaken) | 4 | 2 (multi-MB runtime before content) | 1 |
| Solo CS-student dev speed [×3] | 4 (already known, prototype exists; you write engine pieces) | 3 (new API; batteries included) | 3 (new API + editor workflow) | 4 (great editor; GDScript only on web) | 2 (heavy editor, slow web builds) |
| Debugging [×2] | 5 (Chrome/Safari devtools, source maps, HMR, Spector.js) | 5 (Inspector) | 4 | 3 (desktop debug great; web build debug poor) | 2 |
| Tooling / level editing [×2] | 2 (none; we build a grid editor) | 3 (Babylon Editor, node editors) | 4 (real editor, but cloud-hosted) | 5 (scene editor, GridMap) | 5 |
| Long-term viability [×2] | 5 (largest web-3D ecosystem; monthly releases) | 5 (Microsoft-backed) | 4 (single company) | 5 (foundation) | 3 (licensing-trust history) |
| Co-op path [×1] | 5 (same TS sim can run on a host peer or Node) | 4 (NullEngine server) | 3 | 3 (WebSocket/WebRTC only on web) | 3 |
| **Weighted total** | **73** | 65 | 68 | 55 | 41 |

**Radar placement**
- **three.js — ADOPT** (confidence High). Category: library.
- **PlayCanvas — TRIAL-for-others / not for us.** This is the closest competitor, and the deciding factor is workflow, not tech: the Editor is a browser-hosted cloud tool with code edited in the cloud. This studio is a solo dev plus coding agents editing **local files under git** (CLAUDE.md working rules). Use the PlayCanvas engine without its editor and you lose its main advantage over three.js and pick up a smaller tutorial base.
- **Babylon.js — ASSESS.** A strong all-in-one, but it means relearning an API Sensei doesn't know, in exchange for features (physics, GUI, PBR pipeline) we've decided not to use.
- **Godot 4 web — HOLD for this project.** It becomes the right answer only if the target changes to native/Steam-first with web as secondary. **Reversal condition:** Sensei decides a desktop/Steam release matters more than instant browser links.
- **Unity WebGL — HOLD.** Heaviest download, weakest web debug loop, C# toolchain overhead for a solo dev.

**Renderer choice inside three.js:** `WebGLRenderer` (WebGL 2) now. The supplied candy shaders are GLSL `onBeforeCompile` for r186, so they work as-is. Keep custom shaders to ≤4 (terrain/season tint, water, toon/dither override, sky) so a later `WebGPURenderer` + TSL port stays small. Reassess at Phase 5 (WebGPU = ASSESS).

**Migration cost from prototype:** none needed (new repo). Copy techniques, not files.

**Risk table**
| Risk | L | I | Mitigation |
|---|---|---|---|
| three.js breaking changes per release | High | Med | Pin exact version; upgrade ≤10 releases at a time on a branch with the Playwright smoke + perf scene |
| Building our own editor eats Phase 2 | Med | High | Bootstrap with a PNG-painted terrain map + JSON object list; editor grows incrementally (A3) |
| No engine "batteries" (physics, nav, UI) | Med | Med | Grid world makes them small (own A*, own circle-vs-grid collision, Preact UI); each ≤ a few hundred lines with unit tests |

---

## A2. Runtime architecture

### A2.1 Module layout and boundaries (RECOMMENDED; extends the CLAUDE.md convention)

```
src/
  main.ts            boot: capability check → load manifest → load save → start loop
  core/              loop.ts (fixed-step accumulator), events.ts (typed bus), commands.ts,
                     rng.ts (seeded streams), ids.ts, log.ts (ring buffer), version.ts, config.ts
  world/        ⛔3D  Area, TileMap (typed arrays), Occupancy, Footprint, coords, chunk indexing
  systems/      ⛔3D  clock, weather, movement, collision, pathfind (A*), interaction,
                     inventory, farming, crafting, shops, npc/ (later), quests/ (later)
  state/        ⛔3D  GameState types (the single serializable root), selectors
  save/         ⛔3D  serialize/deserialize, migrations/, storage (IndexedDB), export/import
  data/         ⛔3D  items.ts, crops.ts, recipes.ts, npcs.ts, calendar.ts, asset-manifest.json (generated)
  input/             keyboard, pointer/touch, gamepad → Intents (device-agnostic)
  render/            three.js only here: Renderer, IsoCameraRig, AssetLibrary, TerrainChunks,
                     PropBatches, Actors, Lighting (day/night/season), Water, Weather FX,
                     Occlusion (silhouette/dither), Picking (ray→tile)
  ui/                Preact components: HUD, hotbar, inventory, dialog, shop, menus, bug report
  audio/             AudioService (Web Audio, buses: music/ambience/sfx)
  debug/             overlay, perf panel, cheats, benchmark scene (lazy chunk)
  editor/            in-game level editor (lazy chunk, dev + ?editor only)
```
⛔3D = must not import `three`, DOM or `window`. Enforced with ESLint `no-restricted-imports` and by running those modules' tests in Node (Vitest, no jsdom).

### A2.2 System diagram

```
                 ┌──────────────── Browser main thread ───────────────────────────┐
  keyboard/      │  input/  ──Intents──►  CommandQueue  ◄── ui/ (Preact) ◄─┐      │
  touch/pad ────►│                         │   ▲                           │      │
                 │                         ▼   │ validate                  │      │
                 │   ┌──────────── SIM CORE (pure TS, no three.js) ───────────┐  │
                 │   │ core/loop fixed 60 Hz step                             │  │
                 │   │  clock → movement+collision → interaction(cmds)        │  │
                 │   │  → farming(min hooks) → weather → npc(later)           │  │
                 │   │ DailyTick on sleep: crops, weather roll, restock, save │  │
                 │   │ GameState (plain JSON-able)  · seeded RNG streams      │  │
                 │   └──────┬──────────────────────────────┬─────────────────┘  │
                 │      Events (typed bus)            read-only selectors         │
                 │    ┌─────┼──────────┬───────────┐       │                      │
                 │    ▼     ▼          ▼           ▼       ▼                      │
                 │  ui/   audio/   render/ (three.js)  save/ ──► IndexedDB        │
                 │  store  buses   sync(state) →          │  export/import .json  │
                 │  (signals)       renderer.render()     └──► bug report bundle  │
                 │                   ▲                                            │
                 │   AssetLibrary ◄──┘ manifest + pack bundles (+Draco/Meshopt    │
                 │                     decoder in Worker)                         │
                 └───────────────────────────────────────────────────────────────┘
   Later co-op:  CommandQueue ⇄ transport ⇄ host sim (peer or Node, same systems/)
```

### A2.3 Core loop and "ECS or not"

- **Loop (RECOMMENDED):** rAF drives `input.poll() → sim.step(1/60) × n (max 5, accumulator) → events.flush() → render.sync() → renderer.render()`. Fixed sim step keeps movement and collision stable at 30 fps on phones and matches a future host tick. No interpolation at first (60 Hz step; revisit only if 120 Hz judder is visible).
- **Game time is integer minutes** (`day`, `minuteOfDay`, `season`, `year`). The ratio of real seconds to game minutes is a config value (Advocate decides). The clock pauses on modal menus in single-player.
- **No ECS library.** We expect hundreds to low thousands of entities, most of them static, plus heterogeneous logic. bitecs/miniplex would add learning and debugging cost without a matching requirement. Instead: **systems over plain data stores**. Tile state lives in typed arrays per area, sparse maps hold crops and objects keyed by tile index or id, and entity records carry optional component-like fields. **Revisit threshold:** >5k entities updated per frame.
- **Commands in, Events out.** Every player or UI action is a `Command` (`{t:'till', area, tile}`, `{t:'plant', tile, item}`, `{t:'move', dir}`). Systems validate it, mutate state, and emit typed `Events` (`cropHarvested`, `itemAdded`, `dayStarted`). The UI, audio and render layers react to events and never mutate state. The bus is ~40 lines of our own code, synchronous, typed by a discriminated union. This seam is the co-op boundary, the replay log for bug reports, and the unit-test entry point.

### A2.4 World representation

- **Grid:** 1 u = 1 m = 1 tile (CONFIRMED D-008). Per area: `width×height` typed arrays: `terrain: Uint8` (grass/sand/soil/water/path/cliff…), `height: Int8` (integer levels, 1 m cliffs, ramp/stair tiles), `flags: Uint8` (tilled, watered, blocked, noBuild), `occ: Uint16|Uint32` (occupying object index).
- **Chunks: 16×16 tiles for rendering only:** a terrain mesh per chunk, a prop batch per chunk per pack, and frustum culling per chunk. A tile edit rebuilds one chunk (~256 tiles, well under 1 ms). No streaming. **Threshold:** add streaming only if an outdoor area exceeds ~256×256 tiles.
- **Areas = separate scenes:** `island` (outdoor), each interior, and ruins/caves. The *state* of all areas is always in memory (it's small). Only the *current* area's view is built. Doors trigger fade → dispose view → build new view. Off-screen areas still simulate through the daily tick (crops grow everywhere).
- **Authored layer vs player layer** (key for saves, A4): area JSON from `content/areas/` is the *authored* baseline. Player changes (tilled tiles, placed or removed objects, crops) are a separate layer keyed by stable ids.
- **Terrain rendering:** procedural chunk meshes (top faces + cliff skirts) colored from a small palette texture with a season-tint uniform (Artisan). Water is a plane with a light shader. Golf grass-on-earth blocks are used as authored cliff and terrace props where they look better than generated skirts.

### A2.5 Depth and occlusion

- Real 3D z-buffer = no sprite sorting (resolves brief §6 "sprite layering and depth sorting"). Transparent sorting only matters for water and particles.
- Player/NPC behind a building or tree: **(1) silhouette pass.** Draw actors a second time with `depthFunc = GreaterDepth`, flat tint, one extra draw call each. **(2) Later: dither-fade for big occluders** tagged `occluder` in the manifest. A screen-door (Bayer) discard driven by a per-instance attribute keeps it compatible with instancing and avoids transparency sorting.
- Interiors are separate areas, so no roof-cutaway system is needed.

### A2.6 Isometric camera rig

- **RECOMMENDED: `OrthographicCamera`**, yaw 45°, pitch ~30–35° (Artisan decides). With ortho, tile picking and shadow-frustum fitting become exact math. The `IsoCameraRig` interface hides the type, so a low-FOV perspective is a swap if Artisan prefers the depth cue.
- Follow the player with a critically-damped spring and a small deadzone. Clamp to area bounds. Zoom is 3 discrete steps (wheel / pinch / buttons), implemented as ortho frustum size. No rotation by default. Optional 90° snaps are an OPEN DECISION (they double the art QA for occlusion).
- The shadow camera is fitted to the visible ground rectangle each time the camera moves more than ½ tile. Use `shadowMap.autoUpdate = false` and flag `needsUpdate` on camera move, time-of-day change or world edit. This is a large phone-GPU saving for a mostly static world.
- Zero allocation per frame (fixes prototype debt).

### A2.7 Character movement and collision

- **Movement is continuous, not tile-locked.** The player is a 0.3 m-radius circle at ~4 tiles/s. Collision is circle-vs-tile against `blocked` flags and object footprints (AABBs in tiles), resolved by axis-separated sliding. It's our own code (~150 lines, unit-tested). **No physics library:** nothing in the design needs rigid bodies, and Rapier's WASM would cost hundreds of KB.
- **Tap-to-move:** 8-direction **A\* on the tile grid** (no corner cutting through blocked diagonals) + line-of-sight string-pulling. Paths are capped at ~4k nodes. The same A\* serves NPCs later. **No navmesh** (recast): the world *is* a grid.
- **Input → Intent:** keyboard/gamepad produce `moveDir`; touch produces `moveTo(tile)` or `interact(tile)`; an optional virtual stick (Advocate) produces `moveDir`. The sim only sees intents, so both devices are first-class (D-004).
- **Characters (gap: no rigs in packs).** The render layer supports two actor kinds behind one `ActorView` interface: procedural node-animated (Pocket World `makeCharacter` style) and `SkinnedMesh` + `AnimationMixer` if a rigged GLB is sourced. The sim does not care.

### A2.8 Interaction system

- **Targeting:** keyboard uses the tile in front of the facing direction (with a small "nearest interactable" assist). Touch uses the tapped tile; if out of reach, the game queues `moveTo(adjacent) → interact`.
- **Picking without mesh raycasts:** cast a ray from the camera, intersect the horizontal planes `y = h` for each height level from top to bottom, and accept the first hit where `tile.height == h`. Objects are then found via the `occ` lookup. This is O(levels), robust on terraces, and gives full-tile tap targets (the prototype's big-hit-zone idea, made exact). Mesh raycasts are reserved for the rare non-grid object.
- **Resolution:** `interaction.resolve(actor, tile, heldItem)` returns the first matching rule from data: object def `interactions: [{verb:'harvest', requires?:{tool:'sickle'}}]`, terrain rules (`hoe` on `grass|soil` → `till`), item rules (`seed` on `tilled` → `plant`). Rules live in data tables, never in `if` chains in render or UI code.

### A2.9 Inventory and item data

- `ItemDef` in `data/items.ts`: `id` (stable string, e.g. `seed.kamote`), category, stackMax, sellPrice, tags, `use?` rule, `icon` (generated, A3), `model?`.
- Instance: `{ id, qty, q?: quality, meta?: {...} }`. Inventory: fixed slot array (the hotbar is slots 0..N-1). Chests and shop stock use the same `Inventory` type, keyed by object id.
- **Stable string ids, never array indices**, so saves survive table reordering. Removed items get a migration mapping, not a silent drop.

### A2.10 Crop growth

- **Daily tick (RECOMMENDED; ASSUMPTION that design uses Stardew-like day steps, Advocate to confirm).** On day rollover, for each crop: if watered (or it rained) then `days++`; `stage = def.stages.findLast(s => days >= s.atDay)`; wrong season → wither; then `watered = false`. Sparse `Map<tileIndex, CropState>` per area.
- **Determinism:** any randomness (quality, giant crops, weeds) uses `rng(worldSeed, 'crop', day, tileIndex)`, a hash-derived stream that is order-independent. Results are reproducible in tests, bug reports and future co-op.
- **View:** stage → model id → `InstancedMesh` per (crop, stage) per chunk. The crop models themselves are an asset gap (Artisan: procedural low-poly generator matched to the palette).

### A2.11 Time, calendar, weather

- `clock` system: integer minutes. Hooks on minute, hour and day boundaries. `calendar.ts` data: seasons (length is an OPEN DECISION for Advocate), festivals, shop hours.
- Weather is rolled at day start from `rng(seed,'weather',day)` + a season probability table, so a forecast is trivially possible. Rain sets `watered` on outdoor soil.
- Lighting is a pure function `lighting(minuteOfDay, season, weather) → {sun dir/color, hemi, fog, exposure}` from Artisan's LUT, applied in render only.

### A2.12 NPC schedules (later, shape fixed now)

- `schedule` data: ordered entries `{when: {season?, weekday?, weather?, flag?}, at: minute, area, tile, activity}`.
- **NPC position is a pure function of (def, calendar, flags, time):** no off-screen path simulation. Path with A\* only while the NPC is in the current area, and snap to the schedule target on area entry. This adds nothing to saves except relationships and flags.

### A2.13 UI layer

- **DOM/CSS overlay** (keeps the prototype's strength): crisp text at any DPR, accessibility, safe-area insets, i18n-ready, free hit-testing for touch.
- **Preact + @preact/signals (RECOMMENDED, ~6 KB gz).** Isla has many stateful screens (inventory drag-and-drop, shop, crafting, dialog, journal, settings, bug report) that become painful in vanilla DOM. Preact gives React-style JSX that Sensei already knows, at a fraction of the size. Signals are fed **only by sim events and selectors**, and the UI emits **only Commands**. The UI never imports `three`.
- World-anchored UI (interact prompt, name tags) uses a few absolutely positioned DOM nodes projected each frame (capped at ~10). Canvas-drawn UI is rejected: we'd have to rebuild text layout, focus handling and accessibility ourselves.

### A2.14 Audio

- `AudioService` on raw Web Audio: unlock on first gesture, three buses (music/ambience/sfx) with gain plus a settings model. It reacts to sim events (`cropHarvested → sfx.pop`). Ambience follows area, weather and time.
- **No library until the audio phase** (assets don't exist yet, ASSETS.md §4). Howler.js becomes a candidate only if sprite and iOS-unlock handling proves fiddly.

---

## A3. Content pipeline

### A3.1 Measured facts that shape it (DERIVED from inspecting every in-scope .glb)
- 534 in-scope files (excluding cardboard, fall-guys, candy) total **15.85 MB**, of which **10.22 MB is embedded JPEG atlases**. That is **11 unique images**: one per pack (street-furniture has 3).
- 512 of 534 files are **1 mesh, 1 primitive, 1 material**; the rest have 2–4 primitives. Draco-compressed, single node, few animations.
- **Consequence:** naive `GLTFLoader` use gives one texture and one material *per file* (no cross-file dedupe), so hundreds of materials and no batching. After the pipeline: ~11 textures and ~11 materials for the whole static world, and **~5.6 MB of geometry for the entire library**. A curated island subset should be ~1–2 MB.

### A3.2 Pipeline (Node scripts in `tools/`, run with `tsx`, using `@gltf-transform`)
1. **`assets:scan`.** Read `/home/claude/assets/<pack>/` (read-only) and write `tools/out/asset-catalog.json` covering all 677 files: raw path, pack, bbox, tris, primitives, animation names, atlas hash. This also regenerates the contact sheets.
2. **`content/assets.curation.ts`** (human-edited, typed). One entry per *used* model: `id` (clean name, e.g. `tree.palm.02`), `src`, `scale?` (default = pack factor, e.g. casino ×8–10), `pivot` (`footprintCenter`), `footprint?` (default `ceil(scaled bbox.xz)`), `collision: 'solid'|'none'|'trunk'`, `tags`, `occluder?`, `seasons?: {winter:'noel.pine.snow.10'}`, `interactions?`. Raw names and typos never leave this file (ASSETS.md §5.5).
3. **`assets:build`**:
   - (a) **Bake scale and pivot into the vertices** (never scale in scene code, D-008).
   - (b) **Strip the embedded image** and point every model at the shared `models/<pack>/atlas.webp` (or KTX2 later).
   - (c) **Bundle per pack:** one `.glb` per pack containing the curated models as named nodes, so ~11 requests instead of hundreds.
   - (d) **Compression:** RECOMMENDED: re-encode with **Meshopt + quantization** (`EXT_meshopt_compression`): small decoder, faster decode on weak phones. Keep Draco if a Phase 2 spike shows it is materially smaller. It's a one-flag change in gltf-transform, so decide by measurement.
   - (e) Emit `src/data/asset-manifest.json` (`id → {bundle, node, footprint, collision, tags, tris, anims}`).
4. **`assets:icons`.** Playwright renders each item model in a headless three.js page, at a fixed iso angle, into an icon atlas (closes the ASSETS.md §4 "UI icons" gap with no new art).
5. **`content:validate`** (runs in CI). Every id referenced by areas, items, crops and recipes exists. Footprints in area files don't overlap. No excluded pack is used without a DECISIONS.md entry.

Runtime: `AssetLibrary` loads the manifest, fetches the pack bundles the current area needs (prefetching others when idle), and creates **one material per pack** (with the Artisan shading override). Repeated props become `InstancedMesh` per model per chunk. Unique static props become a `BatchedMesh` per pack per chunk. Node-animated models (windmill, chest) stay as individual `Object3D`s with an `AnimationMixer`.

### A3.3 Level / island authoring for a solo dev
| Option | Verdict |
|---|---|
| Blender scene → GLB | ✗ Free transforms lose footprints, tags, collision and stable ids; round-trips are painful; no gameplay preview |
| Tiled (2D) → JSON | ◐ Fine for terrain painting, but no 3D/iso preview of occlusion and heights, plus a custom exporter to maintain |
| **In-game editor mode** | ✓ **RECOMMENDED.** Same renderer, manifest, footprints and collision as the game. WYSIWYG at the real camera. Doubles as the debug tool. Agents can read and write its JSON |

- **Phase 2a bootstrap (days, not weeks):** the island terrain comes from a hand-painted **PNG map** (R = terrain type palette, G = height level), and objects come from a hand-edited JSON list. That's enough for the first friend build.
- **Phase 2b/3 editor** (lazy chunk, `import.meta.env.DEV` or `?editor`): paint terrain and height, place from a manifest palette with footprint snapping and 90° rotation, erase, set spawn points and doors. Saves `content/areas/<id>.json` through a Vite dev-server plugin endpoint (dev only; prod has no write path). Area JSON shape: `{schema, id, size, terrain(base64 RLE), height(base64 RLE), objects:[{uid, asset, x, z, rot, props?}], spawns, doors}`. Every authored object has a **stable `uid`**, which the save layer depends on.

### A3.4 Data tables
- `src/data/*.ts`: typed TS tables (`satisfies Record<ItemId, ItemDef>`). They give compile-time checks, comments and refactor safety, and they are tree-shaken into the bundle. JSON is reserved for machine-written content (areas, manifest).
- Cross-references are checked by `content:validate` and a Vitest suite.
- P3: a CSV/Sheets → TS generator for balance tuning if Sensei wants spreadsheet balancing.

---

## A4. Save / load

**Format: one JSON document per slot (RECOMMENDED).**
```ts
SaveFile {
  format: 'isla-save'; schema: number;            // integer, bumps on any shape change
  build: { version: string; sha: string };        // game build that wrote it
  createdAt, savedAt: ISOString; playtimeSec: number;
  seed: number;                                   // world seed → all RNG streams
  calendar: { year, season, day, minute };
  players: Record<PlayerId, PlayerState>;         // map from day one (co-op seam), 1 entry now
  inventories: Record<InventoryId, Inventory>;    // player bags, chests, shops
  areas: Record<AreaId, {
    contentRev: number;                           // which authored revision it was diffed against
    tiles: { flags: RLEbase64; terrainOverrides?: RLEbase64 };
    removed: Uid[];                               // authored objects the player destroyed/moved
    placed: PlacedObject[];                       // player objects {uid, asset, x, z, rot, state}
    crops: Record<TileIndex, CropState>;
  }>;
  flags: Record<string, boolean|number>;          // story/mystery progress, unlocks
  quests, relationships, mail: ...;               // as systems arrive
}
```
- **Authored layer + player diff, not a world snapshot.** When Sensei adds a tree or ruin in a new build, existing saves see it. Removed authored objects are tracked by `uid`. If a new authored object lands on a player-occupied tile, the loader resolves it deterministically (player wins; the conflict is logged).
- **Versioning + migrations.** `migrations[n]: (s_n) => s_{n+1}` applied in sequence on load. There is **a fixture save per schema version in `tests/fixtures/saves/`**, and each migration has a test. Migrations are never deleted. A save with `schema > current` (an old build opened after a newer one) is **refused read-only** and never overwritten.
- **Storage.**
  - **IndexedDB** via `idb-keyval` for slots (async, no 5 MB cap, structured).
  - `localStorage` only for settings and last-slot.
  - Call `navigator.storage.persist()` on first save.
  - **Web Locks** (`navigator.locks`) on the slot prevents two tabs clobbering one save.
  - Writes are atomic: write `slot:N:pending`, then swap the pointer. Keep the **last 3 autosaves per slot** as rolling backups (playtest builds *will* ship save-corrupting bugs).
- **When to save.** The canonical save happens at end of day (sleep), matching genre expectations. **Plus a suspend snapshot on `pagehide`/`visibilitychange:hidden`**, because phones discard background tabs. It is resumable once and cleared on the next canonical save. OPEN DECISION for Advocate and Sensei: does the suspend snapshot conflict with intended no-save-scumming?
- **Export/import.** Menu → "Export save" downloads `isla-<slot>-<date>.islasave` (plain JSON, so it's human-diffable for debugging). Import validates the shape, runs migrations, and writes to a slot. This is also the escape hatch for iOS storage eviction and device switching.
- **Co-op readiness (without building co-op).**
  1. All mutable state lives in `GameState`, changed only by Commands.
  2. `players` is a map from day one.
  3. Ids are actor-prefixed (`p1:42`) to avoid collisions.
  4. The daily tick is deterministic from seed + state.
  5. Systems never read wall-clock time or `Math.random`; a lint rule bans them in ⛔3D modules.

  Later model: **host-authoritative** (one player's browser hosts the sim and peers send Commands over WebRTC, or a small Node server runs the same `systems/`), with state and event replication. **Not lockstep:** cross-browser float determinism is too fragile, and the daily tick is the only part that must be bit-exact.

---

## A5. Performance budget (mid-range phone, e.g. 2022–2023 Android mid-tier / iPhone 11–12 class)

| Budget | Target | Hard limit | Notes |
|---|---|---|---|
| Frame time | 16.7 ms (60 fps) mid-tier | 33 ms floor on low tier | sim ≤ 2 ms, render CPU submit ≤ 5 ms, GPU ≤ 10 ms |
| Draw calls (incl. shadow pass) | ≤ 80 | 150 | Achievable because of ~11 pack materials + instancing/batching per chunk |
| Visible triangles | ≤ 150k | 300k | Median prop is 160–2.6k tris; cap ~13.5k models to hero placements |
| Shadow map | 1 directional, 1024² (low) / 2048² (high), static-updated | — | `autoUpdate=false`, refit on camera move |
| Textures in GPU | ≤ 64 MB | 128 MB | Atlases are tiny; the real cost is render targets → no heavy post FX on phones |
| DPR | cap 1.5 phone, 2 desktop; adaptive downscale on sustained > 20 ms | — | Prototype used 1.35/1.7 |
| JS heap | ≤ 150 MB | 250 MB | No per-frame allocation; pooled vectors |
| Initial download (to first playable) | ≤ 5 MB gz | 8 MB | JS ≤ 450 KB gz (three ~170 KB + game + Preact) + decoder + island bundles |
| Load time | ≤ 5 s on 4G mid phone, ≤ 2 s repeat (HTTP cache, later service worker) | 10 s | Interiors and ruins lazy-loaded and prefetched when idle |

**Quality tiers** (auto-picked from the first ~5 s of frame times, overridable in settings): low = no shadows, DPR 1, half grass density, no MSAA; medium; high.

**How to measure**
1. **In-game perf overlay** (`?debug` or backtick key, triple-tap top-left corner on touch): fps, p95 frame ms, `renderer.info` (calls, triangles, geometries, textures), JS heap where available, tier, chunk count.
2. **`?bench`** runs a scripted camera path over the densest authored spot for 30 s and prints p50/p95/p99 frame time + draw calls, with copy-to-clipboard. Sensei and friends paste the numbers into the playtest channel. This is the regression baseline per build.
3. Device debugging: Chrome remote (`chrome://inspect`), Safari Web Inspector, Spector.js for draw-call captures.
4. CI: bundle-size gate (fail if main JS > 450 KB gz or initial assets > 5 MB) via the Vite build report. The Playwright smoke test records load-to-ready time (trend only, not gating).
5. **Reference devices** (Skeptic to confirm): Sensei's phone, one low-end Android, one iPhone, one laptop iGPU. A build doesn't go to friends if `?bench` p95 > 33 ms on the low device.

---

## A6. Dev workflow (solo dev + friend playtests)

- **Repo and CI:** GitHub (private). GitHub Actions on every push runs `typecheck → lint → vitest → content:validate → build → size gate → Playwright smoke`.
- **Hosting (RECOMMENDED):** **Vercel Hobby**, already known from Pocket World. Its free tier includes 100 GB fast data transfer and 100 deployments/day, which is far beyond friend-playtest traffic at ~5 MB per cold load. The build stays a plain static `dist/` with no platform-specific features, so moving is trivial. **Alternative/fallback:** Cloudflare static assets (Workers), which offers free unlimited static requests. Pick it if traffic grows or if Vercel's fair-use terms conflict with any future monetisation (verify terms at that time). itch.io (HTML5 upload) can come later as a discovery channel.
- **Build channels:**
  - `main` → production alias = **stable** (what friends play; saves persist on this origin).
  - `beta` branch → fixed preview alias = **beta** (opt-in friends).
  - Per-PR previews = **dev** (Sensei only).
  - Different origins mean separate IndexedDB storage, so saves don't cross channels. Export/import bridges them.
- **Build stamp:** Vite `define` injects `version` (semver), git `sha` and build date, shown small on the title screen and pause menu and embedded in saves and bug reports.
- **In-game bug report** (pause menu button; F8 on desktop). It collects:
  - build stamp, UA, GPU string (`WEBGL_debug_renderer_info`), screen/DPR, tier
  - last 200 log lines (ring-buffer logger) and the last 200 Commands (replay trail)
  - current save JSON
  - screenshot, captured with `canvas.toBlob` right after a render in the same frame, so no `preserveDrawingBuffer` cost
  - the player's free-text note

  It outputs one downloadable `isla-bug-<sha>-<time>.json` (screenshot as a data URL) plus "Copy summary" for Discord/Messenger. Friends attach the file in the playtest channel. No server or PII in Phase 2. **P2 later:** an opt-in POST to a tiny serverless function that files a GitHub issue (consent screen, no personal data).
- **Crash capture:** `window.onerror` + `unhandledrejection` → toast "Something went wrong. Save a bug report?" with the error pre-attached. A hosted error tracker (e.g. Sentry free tier) is a P2 candidate that needs a DECISIONS.md entry.
- **Debug overlay** (lazy chunk, `?debug`): perf panel, tile coords and info under the pointer, grid/footprint/collision/chunk wireframes, time controls (pause, ×10, skip to next day), give item, set weather/season, teleport, reload area, tier switch. It's built with **lil-gui** (lazy-loaded, never in the main bundle).
- **Automated tests**
  - **Unit (Vitest, Node, no WebGL):**
    - inventory stacking and limits
    - command validation (can't till water)
    - crop growth across days, seasons and rain
    - clock rollover and calendar
    - A\* and collision edge cases (diagonals, corners, terraces)
    - save round-trip and **every migration against its fixture**
    - content cross-reference validation
    - **Golden-run test:** fixed seed + scripted Commands for 28 days → state hash snapshot. This catches accidental non-determinism.
  - **Playwright smoke:** chromium + webkit, desktop + mobile viewport.
    - Boot reaches `window.__isla.ready` with no console errors.
    - Dispatch a scripted till/plant/sleep sequence through the test-only `window.__isla.dispatch` hook (present in test builds only).
    - Save → reload → load → assert state.
    - Capture a screenshot artifact (visual diff is non-gating at first).
- **Definition of a friend build:** CI green + `?bench` within budget on the low reference device + a manual 10-minute play on one phone.

---

## A7. Dependencies (minimal; each justified)

**Runtime (ships to players)**
| Package | Why | Size note |
|---|---|---|
| `three` (exact pin, r186) | Renderer, `GLTFLoader`, `DRACOLoader`/`MeshoptDecoder`, `InstancedMesh`/`BatchedMesh`. The engine decision | ~170 KB gz used surface; decoder WASM/JS shipped in `public/decoders/` |
| `preact` + `@preact/signals` | Stateful DOM UI with JSX Sensei knows | ~6 KB gz together |
| `idb-keyval` | Smallest sane IndexedDB wrapper for save slots | < 1 KB |

**Dev-only / lazy**
| Package | Why |
|---|---|
| `lil-gui` | Debug overlay controls; three.js-ecosystem standard; lazy chunk only |

**Build / tooling (never shipped)**
| Package | Why |
|---|---|
| `typescript`, `vite` | CONFIRMED convention |
| `vitest` | Unit tests for the three.js-free sim; shares Vite config |
| `@playwright/test` | Smoke tests + icon rendering + bench automation |
| `eslint` + `typescript-eslint` | Enforce module boundaries (`no-restricted-imports`), ban `Math.random`/`Date.now` in sim |
| `@gltf-transform/core`, `/extensions`, `/functions` + `meshoptimizer` (+ `draco3dgltf` for reading Draco input) | Asset pipeline: dedupe atlases, bake scale/pivot, bundle, compress |
| `tsx` | Run TS tool scripts without a build step |

**Explicitly not adopted (with the threshold that would change it)**
- Physics engine (Rapier/cannon-es). Adopt only if a mechanic needs rigid bodies.
- ECS library. Adopt beyond 5k per-frame entities.
- Navmesh (recast). Adopt only if non-grid walkable geometry appears.
- State library (Redux/Zustand). Signals plus a single `GameState` suffice.
- React. Preact covers it at ~1/10 the size.
- Post-processing library. Only Artisan-justified effects, hand-written.
- Howler. Adopt in the audio phase only if the Web Audio wrapper falls short.
- Tiled. Superseded by the in-game editor.
- PWA plugin (`vite-plugin-pwa`). **Candidate in Phase 3+** for offline play, an install prompt and iOS storage durability; it needs a "new version — reload" flow and save-version checks first.
- Multiplayer transport. Decided at the co-op phase (WebRTC peer host vs a Node server running `systems/`).

---

## A8. Proposed ADRs (all Status: Proposed)

| ADR | Decision | Deciding reason | Main trade-off |
|---|---|---|---|
| ADR-001 | three.js r186 + TS + Vite, WebGLRenderer | Smallest load + best phone control on the only target; owner already knows it | We build our own editor and small engine pieces |
| ADR-002 | Three.js-free sim core; Commands in, Events out; seeded RNG; fixed 60 Hz step | Testability, save stability, bug-report replay, co-op seam | Some duplication between state and view objects |
| ADR-003 | Tile grid world, 16×16 render chunks, areas as separate scenes, own collision + A\* | The game is grid-native; avoids physics and navmesh dependencies | Non-grid shapes need footprint approximations |
| ADR-004 | DOM overlay UI with Preact + signals | Many stateful screens; text and accessibility for free | One more dependency (tiny) |
| ADR-005 | Save = authored-layer diff in JSON, schema + migrations, IndexedDB, export/import, suspend snapshot | Island content changes every build; phone storage realities | Loader must resolve authored/player conflicts |
| ADR-006 | gltf-transform pipeline: dedupe atlases, bake scale/pivot, per-pack bundles, Meshopt (measure vs Draco) | 64% of in-scope bytes are duplicate textures; draw-call budget | Pipeline is code we maintain |
| ADR-007 | In-game grid editor (after a PNG-map bootstrap) | WYSIWYG at the real camera; doubles as debug tool | ~1–2 weeks of Phase 2/3 effort |
| ADR-008 | Vercel Hobby static hosting with stable/beta/dev channels, GitHub Actions CI | Known workflow, preview URLs, free at playtest scale | Re-check terms before any monetisation; Cloudflare is the fallback |

## A9. Decisions needed from Sensei (batched)
1. **P0. Engine: three.js (recommended) vs PlayCanvas vs Godot.** The rest of this document assumes three.js.
2. **P1. UI framework: Preact (recommended) vs vanilla TS** like the prototype.
3. **P1. Suspend-save on phone tab close:** yes (recommended for phones) / no (save only on sleep).
4. **P1 (with Artisan). Orthographic (recommended) vs low-FOV perspective camera.** Also: allow 90° rotation snaps?
5. **P2. Hosting:** stay on Vercel (recommended) vs start on Cloudflare.

## A10. Self-check
- Simplicity: no service, server, DB, physics, ECS or state library. Every dependency names its requirement. ✓
- Contradictions: brief §6 "sprite layering/depth sorting" is resolved by real 3D (D-002), so no conflict. CLAUDE.md `src/` convention is extended, not replaced, and flagged for approval. ✓
- Biggest uncertainty (confidence Medium): editor effort and the Meshopt-vs-Draco result. Both are scheduled as measured spikes, not assumed.

## Sources (checked 2026-11-27)
- three.js releases: https://www.github.com/mrdoob/three.js/releases
- three.js 2026 changes (third-party): https://www.utsubo.com/blog/threejs-2026-what-changed
- Babylon.js 9.0: https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0
- PlayCanvas plans: https://playcanvas.com/plans · engine v2.20: https://forum.playcanvas.com/t/engine-v2-20-0/42387
- Godot web export docs: https://docs.godotengine.org/en/4.6/tutorials/export/exporting_for_web.html · C# web status: https://forum.godotengine.org/t/is-there-an-update-on-exporting-c-projects-to-web/128821
- Unity 6.6 web browser compatibility: https://docs.unity.com/en-us/engine/6000.6/manual/platform-specific/webgl/intro/browsercompatibility
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Cloudflare Pages vs Workers: https://flaviocopes.com/cloudflare-pages-vs-workers/
