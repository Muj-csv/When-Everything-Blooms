# ARCHITECTURE.md — Isla technical source of truth

Owner: Architect. Status: **Proposed** (Phase 1 planning; nothing here starts production code until Sensei approves). Binding inputs: CLAUDE.md, DECISIONS.md D-001…D-018, Chief Architect rulings R-01…R-12.
Tags: **UNVERIFIED** = not yet measured or tested by us; it gets checked in the spike or task named next to it.
The core systems are **concept-agnostic** (R-01). Pasintabi, Keeper and Low Tide differ only in content (`docs/design/WORLD.md`), never in these modules.

## 1. Stack and pinned versions

Versions were read from the npm registry on 2026-11-27. They are pinned exactly (no `^`). The set has been checked only against declared `peerDependencies`; **UNVERIFIED** until the Phase 2 scaffold installs and builds it.

| Package | Pin | Why (one line) |
|---|---|---|
| `three` | 0.187.0 | The engine. Latest stable (2026-10-30). If `IslaMaterial` fails to compile on it in S1, fall back to 0.186.0 |
| `preact` + `@preact/signals` | 11.2.0 / 2.11.4 | Isla has many stateful screens (shop, sell box, sleep card, settings, bug report). JSX Sensei knows, ~6 KB gz, about 1/10 the size of React |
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

**Not adopted (threshold that would change it):** physics engine (a mechanic needs rigid bodies) · ECS library (>5k entities updated per frame) · navmesh (non-grid walkable geometry) · state library (signals + one `GameState` suffice) · post-processing (never on phones, R-06) · Howler (raw Web Audio falls short) · Tiled (replaced by the in-game editor) · service worker/PWA (Phase 3+, after the version-check flow) · network transport (co-op phase).

## 2. Engine verdict (full matrix in council round1/architect.md §A1)

| Option | Score /85 | Verdict | Deciding reason |
|---|---|---|---|
| **three.js + TS + Vite** | **73** | **Adopt** | Smallest download (~0.2 MB gz core), full control of draw calls on phones, Sensei already ships it |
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
    LOOP[Fixed 60 Hz step] --> SYS[systems: clock, movement, collision, path, interaction, farming, inventory, shop, restoration]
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
```

Frame order: `input.poll → sim.step(1/60) × n (accumulator, max 5) → events.flush → render.sync(state) → renderer.render`. The frame delta is clamped, and the accumulator is reset when the tab becomes visible again.

## 4. Folder structure (extends the CLAUDE.md `src/` convention; the Chief Architect must approve the added folders)

```
src/
  main.ts       boot: capability check → manifest → save → loop; WebGL-unsupported fallback
  core/    ⛔  loop, commands, events, rng (seeded streams), ids, log (ring buffer), config, GameState types
  world/   ⛔  Area, TileMap (typed arrays), occupancy, footprints, coords, chunk index
  systems/ ⛔  clock, movement, collision, pathfind, interaction, farming, inventory, shop, restoration
  save/    ⛔  schema, migrations/, serialize, storage (IndexedDB), export/import
  data/    ⛔  items, crops, actions, interactions, restorations, calendar, lighting (Artisan), asset-manifest.json (generated)
  input/       pointer/touch/keyboard → Commands; highlight-before-commit
  render/      renderer, IsoCameraRig, AssetLibrary, materials/IslaMaterial.ts (Artisan), terrain, props, crops, actors, occlusion, picking
  ui/          HUD, seed hotbar, shop, sell box, sleep card, Remember card, settings, bug report, onboarding hints
  audio/       Web Audio service (music/ambience/sfx buses)
  debug/       overlay, bench (lazy chunks)
  editor/      in-game editor (dev builds only, after the PNG bootstrap)
content/  areas/*.json, maps/*.png, assets.curation.ts, atlas-remaster.ts (Artisan), anims/
tools/    asset pipeline, content:validate, banned-name check
public/   assets/ (generated bundles + atlases, committed), decoders/draco/, version.json (generated)
tests/    unit/, e2e/, fixtures/saves/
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
  | { t: 'act'; tile: TileRef; hold?: boolean }        // auto-tool: the sim resolves the verb
  | { t: 'selectSlot'; slot: number }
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
  | { e: 'commandRejected'; seq: number; reason: RejectReason }
```

Rules: Commands are validated, then applied or rejected with a reason event. Events are synchronous, typed and flushed once per frame. The last 200 Envelopes are kept for bug-report replay. Commands are the future co-op boundary (host-authoritative, not lockstep; only the daily tick must be bit-exact).

## 6. World grid, chunks, areas

- **Grid:** 1 u = 1 m = 1 tile (D-008). Each area holds typed arrays: `terrain: Uint8` (grass/sand/soil/water/path/cliff), `height: Int8` (integer 1 m levels + ramp tiles), `flags: Uint8` (tilled, watered, blocked, noBuild), `occ: Uint16` (occupying object index).
- **Sizes:** the full island greybox is 80×64 (S1, R-09). The 0.3 slice is ≤48×36 playable tiles (R-08). Tiles outside the slice are gated by the concept's barrier (e.g. Pasintabi fog), not cut from the data.
- **Chunks:** 16×16 tiles, used for rendering only. 80×64 gives 5×4 = 20 terrain chunks, about 6 visible at default zoom. Each chunk has one terrain mesh and one prop batch per atlas, culled per chunk. A tile edit rebuilds one chunk (<1 ms target, **UNVERIFIED**). No streaming below ~256×256 tiles.
- **Areas = separate scenes:** the outdoor island plus interiors. The state of every area always stays in memory. Only the current area's view is built; a door does fade → dispose → build. Off-screen areas still run the daily tick.
- **Authoring:** bootstrap from a hand-painted PNG map (R = terrain, G = height) + a JSON object list; later an in-game editor (dev builds only) saves `content/areas/<id>.json` through a Vite dev-server endpoint. Prod has no write path.
- **Authored layer vs player layer:** `content/areas/<id>.json` is the baseline, and every authored object has a stable `uid`. Player changes are a separate layer (§13). Restoration progress `regions[id].bloom` is sim state; the render layer only animates Artisan's mask (8×8-tile texels).

## 7. Camera rig (R-03: both projections, Sensei picks after S1, a tie goes to orthographic)

- One `IsoCameraRig` with `projection: 'persp' | 'ortho'` (config, plus `?cam=` in dev). Both share **yaw 45°, pitch 40°** (pitch is a config value; S1 also tests 35°).
- **Perspective candidate:** vertical FOV 20°.
- **Zoom = visible tile width on the short screen axis**, 3 steps: phone 9/12/16, desktop 14/20/28 (Artisan). Perspective solves camera distance from that width (portrait uses the horizontal FOV). Ortho sets the frustum half-width and sits at the same distance, so near/far and shadows behave identically.
- **Near/far** are derived from the zoom step and the area's height range, keeping the ratio tight. This protects depth on cliffs and the 0.04 m tilled-soil lift.
- **Follow:** a critically damped spring with a small deadzone, clamped to area bounds. No rotation in v1. Zero allocation per frame.
- **Shadows:** one directional light with `autoUpdate = false`. The frustum is refit to the visible ground (4-corner unproject) when the camera moves more than ½ tile, the time-of-day step changes, or the world is edited.
- **Occlusion (R-04):** a player silhouette pass (`GreaterDepth`, +1 draw) and occluder dither-fade via a per-instance attribute (0 extra draws). Candidates come from a fixed stencil of ~20 tile offsets toward the camera, looked up in `occ` (no raycasts). Faded objects keep full shadows. Both ship in 0.3 if S1 passes its frame-time gate; otherwise silhouette only. Per-instance data on `BatchedMesh` is **UNVERIFIED** (S1).

## 8. Collision and pathfinding

- **Player:** a circle of radius 0.3 m moving continuously at ~4 tiles/s (data). Collision is circle-vs-tile against `blocked` and object footprint AABBs, with axis-separated sliding. Height changes only on ramp tiles. No physics engine.
- **Tap/click-to-move:** 8-direction A* on the grid (no corner cutting past blocked diagonals), line-of-sight string-pulling, capped at 4k nodes. The same A* serves NPCs later.
- **Picking:** the camera ray (same code for both projections) is intersected with the planes `y = h`, top level first; the first tile whose height equals `h` wins, then `occ` gives the object. Touch assist: if the tapped tile has nothing actionable, take the nearest actionable neighbour within 0.5 tile of the tap point (tuned in S1/S3).

## 9. Interaction and auto-tool ("point at the thing")

1. **Point:** PC hover or WASD facing; touch-down on mobile. The target highlights (*highlight-before-commit*) with a verb label.
2. **Commit:** click, tap release or E sends `act(tile)`. If the target is out of reach, the sim queues `moveTo(adjacent) → act`. Hold repeats the action.
3. **Resolve:** `interaction.resolve(actor, tile, selectedSlot)` returns the first matching rule from `data/interactions.ts`. Rules have the shape (target kind + state [+ selected item]) → verb (+ the implied tool for animation). For example: tree → chop, dry crop → water, grass → till, tilled + seed selected → plant, ripe → harvest. **Till never applies to a planted tile.** The hotbar holds seeds and items only, never tools.
4. **Act:** each verb's timing lives in `data/actions.ts` as `{durationTicks, impactTick}`. The sim changes the tile **at `impactTick`**, so animation never drives gameplay (it stays deterministic and co-op-safe). Clips are authored to match those timings.

## 10. Time and calendar

- Game time is integer minutes `{year, season, day, minute}`. The real-time rate derives from the data value `dayLengthRealMin` (starting at 10–12, R-08). **Day 1 starts at 15:00** (data).
- The clock pauses on modal UI, the Remember card and a hidden tab. The day-end rule and latest bedtime are Advocate's (GAME_DESIGN.md).
- `sleep` runs the **DailyTick** (crops, restock, weather later), then the canonical save, then `dayStarted`.
- **Remember card (R-08):** on `restorationCompleted` the clock pauses, render draws one tinted frame and stops the loop (a renderer still), and the DOM card shows ~3 lines of text. No new art, and no GPU cost while it is open.
- Lighting is a pure function `lighting(minute, season, weather)` with Artisan's LUT in `data/lighting.ts`; only render applies it. Seasons and rain exist in the model but are **Won't for 0.3**.

## 11. Crop growth

- Crops are stored in a sparse `Map<tileIndex, CropState{crop, days, stage, watered, q?}>` per area. `CropDef` holds `stages[{atDay, model}]`, a sell price and seeds.
- **DailyTick:** if watered, `days++`. The stage is then the last one with `atDay ≤ days`. Unwatered crops **pause; they never die** (R-08). Finally `watered = false`.
- Any randomness uses `rng(seed, 'crop', day, tileIndex)`, a hash stream that does not depend on iteration order.
- **View:** one `InstancedMesh` per (crop, stage) per chunk. Crop models are procedural (Artisan). 0.3 ships one crop; a second is a Should.

## 12. Inventory and item data

- **ItemDef** (`data/items.ts`, `satisfies Record<ItemId, ItemDef>`): `id` (a stable string such as `seed.crop1`), category, stackMax, sellPrice, tags, icon, `model?`.
- **Instance:** `{id, qty, q?, meta?}`. An inventory is a fixed slot array; the hotbar is slots 0…N-1. Sell box, shop stock and later chests use the same `Inventory` type. Money is integer coins.
- **Ids are stable strings, never array indices.** A removed item gets a migration mapping, not a silent drop.

## 13. Save format

```ts
SaveFile {
  format: 'isla-save'; schema: number; build: { version; sha }; createdAt; savedAt; playtimeSec;
  seed: number; calendar: { year; season; day; minute }; coins: number;
  players: Record<PlayerId, PlayerState>;          // a map from day one (co-op seam)
  inventories: Record<InventoryId, Inventory>;
  areas: Record<AreaId, { contentRev: number; flags: RLEb64; terrainOverrides?: RLEb64;
                          removed: Uid[]; placed: PlacedObject[]; crops: Record<number, CropState> }>;
  restorations: Record<RestorationId, { delivered: Record<ItemId, number>; done: boolean }>;
  regions: Record<RegionId, { bloom: number }>; flags: Record<string, boolean | number>;  // mystery, hints, cards seen
}
```

- **Diff on the authored world, not a snapshot.** New authored content appears in old saves. Player-removed objects are tracked by `uid`. If a new authored object lands on a player-occupied tile, the player wins, and the conflict is logged. A `removed` uid that no longer exists is ignored.
- **Schema + migrations:** `migrations[n]: S_n → S_{n+1}` run in sequence on load. One fixture per schema version (`tests/fixtures/saves/`) and a test per migration; migrations are never deleted. A save with `schema > current` opens **read-only and is never overwritten**.
- **Storage:** IndexedDB `isla/slots` (`localStorage` only for settings and last slot). One readwrite transaction rotates `current → bak0 → bak1 → bak2` and writes the new `current`: atomic, with **3 rolling backups**. Every write is validated first (serialize → parse → shape check). `navigator.locks` keeps one writer; a second tab opens read-only (BroadcastChannel).
- **When:** canonical save on sleep. A **suspend snapshot** on `pagehide` / `visibilitychange: hidden`, resumable once, cleared by the next canonical save. Whether `restorationCompleted` also saves is Advocate's call.
- **Durability:** `navigator.storage.persist()` is requested after the first sleep and its result goes into bug reports (Safari behaviour **UNVERIFIED**, S1). **Export/import** `isla-<slot>-<date>.islasave` (plain JSON); import rejects unknown keys and `__proto__`, migrates, and refuses newer schemas. In in-app browsers (Messenger, Discord) a banner says "open in Safari/Chrome to keep your save".

## 14. Asset pipeline (R-06: one pipeline; Architect owns the code, Artisan owns the remaster data)

Measured by the Chief Architect: 677 GLBs = 25.5 MB. Embedded images = 18.3 MB, but only 52 are unique (4.0 MB), so 14.3 MB is duplication.

1. `assets:scan`: write a catalog of every raw GLB (pack, bbox, tris, primitives, anims, image hashes) and regenerate the contact sheets.
2. **Curate** (`content/assets.curation.ts`, human-edited): a clean `id`, `src`, `scale?`, pivot, `footprint?`, `collision: solid|none|trunk`, tags, `occluder`, `castsShadow`, `swayAmp`, `emissiveMask?`, `seasons?`. Raw names and typos never leave this file.
3. **Strip + hash-dedupe images.** Dedupe by content hash, not by pack, because some packs carry several images.
4. **Remaster** (`assets:atlas`): apply Artisan's `content/atlas-remaster.ts` (HSV targets, swatch recolours, variants, emissive masks) and write `atlas.<variant>.webp`. First-load atlases total ≤0.6 MB.
5. **Bake scale and pivot into the vertices** (scale rule: 1 u = 1 m = 1 tile, **never scale in scene code**, D-008). Pivot = footprint bottom-centre; footprint defaults to `ceil(scaled bbox.xz)`; `swayAmp` × height weight → `_SWAY` vertex attribute.
6. **Bundle per pack:** one GLB per pack with the curated models as named nodes, so ~11 requests instead of hundreds.
7. **Compress with Draco** (the default; R-09). The decoder is self-hosted in `public/decoders/draco/` and decodes in a Worker. S1 also measures Meshopt; switching is one flag.
8. **Emit the manifest** `src/data/asset-manifest.json`: `{ schema, packs: {pack: {bundle, atlases[{variant, hash, bytes}], licence: 'verified'|'unknown'}}, models: {id: {pack, node, footprint:[w,d], collision, tags, occluder, castsShadow, tris, anims[]}} }`.
9. `content:validate` (CI) fails on: a missing referenced id; overlapping footprints; any quarantined asset (R-10: cardboard, fall-guys, casino money/slots, street vehicles/signs, construction power tools/container, castle weapons/siege); a banned name (`fall-guys`, `cardboard`) anywhere in `dist/`; or a **public-channel build** containing a pack whose licence is `unknown`.

## 15. IslaMaterial integration point (Artisan owns the content; Architect reviews)

- `render/materials/IslaMaterial.ts` exports `createIslaMaterial({atlas, variant, defines})`. This is **the only way a mesh gets a material**. `AssetLibrary`, terrain, crops and actors all call it, and there is one instance per atlas and variant.
- **Custom shaders, ≤4 total:** IslaMaterial (props; terrain via `#define TERRAIN`; crops; skinned characters; dither), water, sky, and one unlit silhouette/rim pass. No post-processing on phones.
- **Contract:** shared uniform objects (time, grading, wind, bloom) referenced by every instance (O(1) updates). Tier features are `#define`s; every permutation (static/instanced/batched/skinned × sway × dither) is listed and **pre-compiled with `renderer.compileAsync` behind the loading screen**. A custom depth material carries sway and ignores fade. A typed `IslaMaterialParams` + one GLSL chunk per feature keeps a WebGPU port local.
- **Characters:** one `ActorView` (`SkinnedMesh` + `AnimationMixer`) for both the procedural chibi and the CC0 fallback. ≤16 bones with tool sockets; mixers tick only on screen; **≤8 animated actors** (R-07). The sim exposes only `{pos, facing, action, actionStartTick}`.

## 16. Performance budget (R-05, mid-range phone) and how we measure it

| Budget | Target | Hard cap |
|---|---|---|
| Draw calls (shadow pass included) | ≤80 | ≤150 |
| Visible triangles | ≤150k | — |
| First download (gz) | ≤5 MB (JS ≤450 KB) | 8 MB |
| Time to playable | ~5 s on 4G | 10 s |
| Frame time p95 | ≤16.7 ms mid phone | ≤33 ms low Android |
| DPR / shadows | cap 1.5 on phones; one shadow map (1024 Mid, 2048 High, off Low) | — |
| JS heap | ≤150 MB | 250 MB |

- **Draw-call sub-budget at Mid** (≈73 total): terrain 6, static props ~18, grass + crops ~10, ambient ≤6, water + sky 2, actors + silhouette 8, ring/rim 3, shadow casters ~20. Any new effect must name the bucket it draws from.
- **Quality tiers** (Low/Mid/High) are auto-picked from the first ~5 s of frame times and can be overridden in settings. Low means no shadows, DPR 1 and half grass. Grass density drops before draw calls rise.
- **Measured by:** **`?bench`** (scripted 30 s camera path over the densest spot → p50/p95/p99 frame time + `renderer.info` per labelled bucket, JSON + copy-to-clipboard); the live debug overlay; the **CI size gate** (fail if main JS > 450 KB gz or initial assets > 5 MB); Playwright load-to-ready trend (not gating).
- **Reference devices:** Sensei's phone, one iPhone (Safari), one low-end Android, one laptop iGPU. **No build goes to friends while low-device `?bench` p95 > 33 ms.**

## 17. Dev workflow

- **Repo/CI:** private GitHub repo; Actions runs `typecheck → lint → vitest → content:validate → build → size gate → banned-name grep → Playwright smoke`.
- **Hosting:** Vercel Hobby, plain static `dist/` (nothing Vercel-specific, so moving is trivial). **Channels:** `main` → stable, `beta` branch → beta, PR previews → dev. Separate origins mean separate saves; export/import bridges them.
- **Playtest gating (R-09), until `LICENSES.md` (S4) is complete:** links shared privately only, unguessable project URLs, `X-Robots-Tag: noindex` on every response + `robots.txt` disallow. Builds use the `playtest` licence mode (tolerates `unknown`); `public` mode fails on it. **UNVERIFIED:** whether Vercel Hobby can password-protect the production domain. If Sensei wants a real login gate, the option is Cloudflare static hosting + Cloudflare Access email allowlist (free-tier limits UNVERIFIED); checked in S4.
- **Build stamp:** `version + sha + date` is injected via Vite `define`. It shows on the title screen and pause menu, and goes into saves and reports. `/version.json` is polled on focus and shows a "New version, reload" prompt.
- **In-game bug report** (pause menu; F8) downloads `isla-bug-<sha>-<time>.json` + "Copy summary": build stamp, user agent, GPU string, screen/DPR, tier, `storage.persist` result, last 200 log lines, last 200 Command envelopes, current save JSON, screenshot (`toBlob` straight after a render), the player's note. No server, no personal data in Phase 2. `window.onerror` / `unhandledrejection` offer a pre-filled report.
- **WebGL context loss:** the game pauses and shows "Restoring…", then rebuilds every view from sim state. Nothing is lost, thanks to the sim/render split.
- **Debug overlay** (`?debug`, backtick, or triple-tap top-left; lazy): perf panel, tile/object info under the pointer, grid/footprint/collision/chunk wireframes, time controls (pause, ×10, next day), give item, teleport, tier/camera/occlusion toggles.

## 18. Test hooks

- **`window.__isla`** (test/dev builds only; removed from prod by `define`): `ready: Promise`, `dispatch(cmd)`, `step(n)`, `state()` (frozen copy), `hash()`, `loadSave(json)`, `exportSave()`.
- **URL flags:** `?seed=`, `?cam=persp|ortho&pitch=`, `?tier=`, `?mat=isla|std`, `?occ=off|sil|both`, `?codec=` (S1), `?bench`, `?debug`, `?editor` (dev).
- **Unit (Vitest, Node):** command validation; inventory stacking; the interaction table (till never touches a planted tile); crop pause/growth; clock rollover and Day-1 15:00; A* and collision (diagonals, terraces); restoration delivery; save round-trip + every migration against its fixture; content cross-references; **golden run** (fixed seed + scripted Commands for 7 days → state-hash snapshot).
- **Playwright smoke** (chromium + webkit, desktop + mobile viewport): boot to `ready` with no console errors; till → plant → water → sleep → harvest via `dispatch`; save → reload → load and assert equal state; a screenshot artifact (not gating).

## 19. ADRs (all Status: Proposed)
| ADR | Title |
|---|---|
| ADR-001 | Engine: three.js 0.187 + TypeScript strict + Vite, WebGLRenderer |
| ADR-002 | Three.js-free sim core: Commands in, Events out, seeded RNG, fixed 60 Hz step |
| ADR-003 | 1 m tile grid, 16×16 render chunks, areas as scenes, in-house collision + A* |
| ADR-004 | One camera rig with perspective and orthographic; Sensei chooses after S1 (D-011) |
| ADR-005 | Occlusion: player silhouette + per-instance dither from a grid stencil |
| ADR-006 | DOM overlay UI with Preact + signals |
| ADR-007 | Asset pipeline: gltf-transform, hash dedupe, remaster stage, per-pack bundles, Draco self-hosted |
| ADR-008 | IslaMaterial as the single material factory; ≤4 custom shaders; no phone post-processing |
| ADR-009 | Characters: one skinned ActorView; action timing in data, never in animation |
| ADR-010 | Save: diff on the authored world, schema + migrations, IndexedDB + backups + export + suspend snapshot |
| ADR-011 | Authoring: PNG-map bootstrap, then an in-game editor (dev-only write path) |
| ADR-012 | Hosting and channels on Vercel Hobby; playtest builds unlisted until the S4 licence ledger is complete |
| ADR-013 | Performance budget and measurement: `?bench`, labelled buckets, CI size gate |

## 20. Phase 2 spike S1: technical plan (gate G0, end of week 2; R-09)

**Goal:** prove the render and performance path on the **full 80×64 greybox**, on iPhone Safari and a low-end Android, before any feature work.

**What gets built** (throwaway quality is fine, except the pipeline and the camera rig, which are kept):
1. **Pipeline-lite:** scan → curate ~30 models → strip/dedupe → bake → bundle → Draco/Meshopt → manifest. The remaster runs only if Artisan's recipe is ready; otherwise it passes images through unchanged.
2. **Terrain:** a PNG-map loader (R = terrain, G = height), a chunk mesher (top faces + cliff skirts, 3 levels) and a water plane.
3. **Dressing:** one densest-grove block plus a house block, placed from JSON.
4. **Camera:** `IsoCameraRig` with both projections, 3 zoom steps, follow, shadow refit, picking + highlight.
5. **Occlusion:** silhouette + dither. **IslaMaterial v0** (Artisan) vs `MeshStandardMaterial`, with permutations pre-compiled.
6. **Actors:** a capsule player (or the S2 chibi if it is ready) plus 7 skinned clones on looping clips.
7. **Debug overlay + `?bench`.**

| Check (S1) | Pass gate |
|---|---|
| Frame time at Mid | p95 ≤16.7 ms mid phone; ≤33 ms low Android; iPhone Safari recorded |
| Draw calls / triangles | ≤80 at Mid (≤150 on any tier), per labelled bucket; ≤150k tris |
| Download / time to playable | ≤5 MB gz; ~5 s on throttled 4G **and** one real phone on mobile data |
| Camera comparison | 4 pairs (ortho/persp × pitch 35°/40°) at identical framing; blind preference from Sensei + 3 friends |
| Tap accuracy | 200 scripted taps on terrace edges per camera: 0 mis-picks. A human tap pass is folded into S3 |
| Occlusion | player never fully hidden (frames sampled every 250 ms); occlusion CPU ≤0.2 ms; dither GPU <0.5 ms mid phone; draw calls unchanged while fading |
| Shaders | first-frame hitch ≤50 ms after loading; program count logged; IslaMaterial not slower than Standard |
| Actors | 8 actors, mixer + skinning ≤1 ms CPU on the low device |
| Stability | 10 min on iPhone Safari with no reload or context loss; heap ≤150 MB; forced `WEBGL_lose_context` recovers |
| Codec | Draco vs Meshopt: bytes and decode ms logged; ADR-007 finalized from them |
| Storage | `storage.persist()` result and IndexedDB round-trip on each device |

**Outputs:** bench JSON per device, the labelled screenshot set, and a one-page report to Sensei, who picks the camera (logged in DECISIONS.md). **If a check fails:** over 80 draws → per-feature cost report, Sensei chooses cuts (no silent cuts) · dither misses its gate → silhouette only (R-04) · iPhone reloads → lower default tier, shadows off on Low, smaller textures · mis-picks → larger touch assist, or ortho.

**Timebox:** ~16 h. If it overruns, cut in this order: the codec comparison, then the skinned clones (moved to S2).
