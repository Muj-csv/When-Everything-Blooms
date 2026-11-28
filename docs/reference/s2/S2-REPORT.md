# S2 report: character kit + IslaMaterial (Artisan, 2026-11-27)

## v3 (2026-11-28): player readability, speed-driven gait, brighter wheelbarrow
**Readability.** The player (def `halo: true`) gets a flat cream hull (#fbefc8, 1.9x the ink width, 4 cm behind it) outside the ink hull, built in `ChibiActor` from the ink material via `createInkHalo` (materials/IslaMaterial.ts). No new draw for NPCs; the player costs +1 draw (3). Coat tokens unchanged (hub-grass gate holds). Lab: `view=read` (player on 5 grounds), `halo=0` shows v2. Numbers: `python3 -I docs/reference/s2/measure_read.py` on `s2-read-*.png`, hub day, zoom 12, WCAG vs the rendered ground:

| Ground (rendered) | v2 edge (ink only) | v3 edge (best of ink / halo) | body median v2 -> v3 |
|---|---|---|---|
| grass #8eba5b | 6.15 | 6.15 (6.15 / 1.96) | 4.34 -> 3.97 |
| tilled soil #895d3d | **2.94** | **4.95** (2.94 / 4.95) | 1.72 -> 1.72 |
| snow #ffffe4 | 15.90 | 15.90 (15.90 / 1.13) | 9.57 -> 7.73 |
| red roof #d76040 | 4.33 | 4.33 (4.33 / 3.24) | 2.62 -> 2.52 |
| grey stone #9ea698 | 6.43 | 6.43 (6.43 / 2.19) | 3.81 -> 2.94 |
Reading: the dark ink carries grass, snow, roof and stone; the cream halo carries tilled soil (2.94 -> 4.95, the v2 failure) and gives a second edge on dark roofs. Every ground now has an edge >= 4.3:1. The coat body itself stays 1.7:1 on soil; the edge, cream scarf and halo do the finding. Halo width follows `uInkPx` (so DPR). If it reads too sticker-like, lower `widthMul` in `createInkHalo`.

**Gait (`timings.ts`).** `walkCycleHz(mps)` = clamp(1.4 + 0.34 v, 1.6, 2.9): 1.91 Hz at 1.5 m/s, 2.59 Hz at 3.5. `gaitLift(mps)` ramps 0 -> 1 over 1.6 -> 3.5 m/s and adds a 5 cm hop, 7 deg lean, +80% leg and +50% arm swing (the legs are 0.19 m, so planted feet at 3.5 m/s would need ~7 Hz). `ChibiActor.setSpeed(mps)` sets it; without a call the actor estimates speed from its root's movement (70 ms smoothing, teleports ignored), so `characterActors.ts` needs no change (calling `setSpeed(hypot(vx, vz))` is better when the sim speed is known). Poses stay on twos: while walking, 6 poses per stride cycle (15.6 Hz at 3.5 m/s), so contacts and passes stay even. Stance-phase foot slip (`view=gait`, `s2-gait-z9.png`): 39% at 1.5 m/s, 42% at 2.5, 46% at 3.5 (v2 gait at 3.5 would be ~100%+), with the boots lifting 11 cm; it reads as a trot, not a skate. Not a phone number; judge on device.

**Icons.** Manifest fields `gain` / `shade` (iconPage.ts) brighten the albedo before the 4 bands; wheelbarrow uses gain 2.8, shade 0.7 (steel tub now reads grey-blue instead of near-black). Sheet regenerated; the other 25 icons are byte-identical. v2 stills kept as `*-v2.png` (and `icons-sheet-v2.png`).

## v2: silhouette-first kit, ramp materials, ink, motion craft, pack icons (D-037…D-040)
Method source: Sensei's `pixel-explainer-reels` skill (The look 3–5, Construction, Motion rules, `shapes.js`, `pixelkit.js`), adapted. The world stays smooth-rendered. Ramps derive from ART_DIRECTION tokens, not from the skill's palette. No branding is copied.

**What changed**
- **Construction** (`src/render/character/shapes.ts`, `kit.ts`, `items.ts`):
  - Every part starts as a 2D outline of 10–25 points (sharp points tagged `'s'`) or a lathe profile. There are no sphere or box stacks.
  - **Extruded with a small bevel:** fringe, beard, moustache, lapels, apron, shawl point, coat tails, scarf tail, satchel, boots, cap peak, props.
  - **Mirrored** (`mirrorX`) when symmetric. **Wrapped** (`wrapY`) round the body when a piece lies on it.
  - **Lathed:** head, hair caps, buns, hats, torsos, sleeves with cuff creases, legs, hands, jar, turnip.
  - **Decals:** eyes, brows, tears, cheeks, buttons and toggles are flat shapes ray-projected flush onto the faceted head.
  - **One draw for the body + one ink hull, sharing geometry and skeleton.** There are 15 bones; a `sway` bone was added for the secondary motion.
- **Materials** (`materials/ramps.ts`, `IslaMaterial.ts` `ISLA_RAMP` / `ISLA_INK`):
  - **Ramps.** Each token is the *light* band of a 4-band ramp. Shadow (L×0.64) and mid shift 34% / 14% toward the grade's shadow tint (cooler, purpler). Highlight shifts 30% toward the key colour. Bands are output flat.
  - **Re-grading.** The `RampAtlas` (one RGBA texture) re-derives on every `applyGrade`, so region light flows into every character.
  - **Crease.** Bevel bands and sharp lathe rows lift a lit band by one step.
  - **Faces and hands are "soft"** (mid/light bands only), so no hard terminator crosses a face.
  - **Ink.** An inverted hull, 1.5 px × DPR in screen space, pushed 2 cm back so it never pokes through overlaps. Its colour is the part's shadow band darkened toward `#2e2230` (sel-out). It is never `interact.ink` or `actor.xray`.
- **Motion** (`timings.ts`, `clips.ts`, `ChibiActor.ts`; all timings in the table):
  - **Hoe** = anticipation 120 (crouch + wind-up, slow-in) → strike 90 (ease-in to impact, tile change at t13) → overshoot 70 → settle 130.
  - **Let-go** = gather 300 → hold while the ring fills 800 (breathing, the lean builds) → release 220 (arms open, rise, ease-out-back; the jar empties at t66) → settle 520.
  - **Poses on twos** (15 poses/s), counted from each action's start and snapped to its keys. The root and camera stay smooth.
  - **Squash:** 3% on walk contacts, 6% on impact, 9% on `land()` (a walk→idle stop plays at half strength), and a stretch on release.
  - **Secondary motion** (one per character; idle sway + stride-locked lag + a kick on impacts and landings):

    | Character | Secondary motion |
    |---|---|
    | Player | scarf tail |
    | Wyn | bun bob |
    | Corwin | coat-tail flap |
    | Pell | veil sway |
    | Fen | brush-and-bun wobble |
    | Oswin | apron sway |

**Cost per character (measured; "visible" = without the 4 hidden eye variants)**
| | Wyn | Corwin | Player | Pell | Fen | Oswin |
|---|---|---|---|---|---|---|
| tris visible | **1,378** | **1,310** | **1,388** | **1,212** | **1,262** | **1,030** |
| tris drawn (all eye variants) | 1,518 | 1,450 | 1,528 | 1,352 | 1,402 | 1,170 |
| draws / bones | 2 / 15 | 2 / 15 | 2 / 15 | 2 / 15 | 2 / 15 | 2 / 15 |
- All six are now ≤1,400 visible, inside the ART_DIRECTION budget of ~800–1,500 (v1 was ~1.4–1.7k).
- The ink hull re-draws the same triangles.
- 8-actor CPU (mixer + layers + bones) is 0.07–0.24 ms/frame on the SwiftShader host. That is not a phone number.

**Contrast gate: player coat vs grass (blocker fixed)**
- **Token change:** `actor.coat` moves from `#c9654f` to **`#86352c`** (deep madder).
- **Token vs token:** grass `#7fae5c` 3.17:1 (v1: 1.49:1).
- **Rendered, hub day:** measured on `s2-lineup-noink-z12.png` against rendered grass `#8eba5b`:

  | Coat band | Contrast | Share of coat pixels |
  |---|---|---|
  | Shadow | 5.52:1 | 48% |
  | Mid | 4.34:1 | 30% |
  | Light | 3.29:1 | 17% |
  | Highlight | 1.90:1 | 4.5% |
  | **Area-weighted** | **4.3:1** | |

- **Ink silhouette vs grass:** 6.9:1.
- **Spring held meadow:** coat 4.39:1, skirt 3.22:1.
- **Other grounds (token):** path 4.16, sand 5.58, hay 4.30, snow 7.24.
- **Fails: soil.dry, 1.21:1.** On tilled soil the ink outline (≥5:1) and the cream scarf carry the read.
- **Needs a doc edit (not my file):** ART_DIRECTION §6/§9 still list `#c9654f` and "no outlines". D-038 supersedes both.

**Icons (D-040; `tools/icons/`, `public/icons/` + `icons.json`, sheet `icons-sheet.png`)**
- **Method:**
  - Headless Chrome + SwiftShader driven by `python3 -I tools/icons/render_icons.py`.
  - A Vite dev server serves the raw packs read-only through an allow-listed `/packs/<pack>/<model>.glb` route. It serves only `.glb` and executes nothing from the packs.
  - Each icon is rendered at 48 px with the model's own atlas through 4 hue-shifted bands.
  - The CPU post pass does a 1-px ink outline (silhouette + inner depth steps), a crease highlight, and an OKLab snap to the game palette (`materials/palette.ts`: ART_DIRECTION tokens + crop/item colours).
  - Output is ×4 nearest, so 192 px.
- **From the pack files (19):**

  | Pack | Icons (model) |
  |---|---|
  | construction | axe, shovel, hammer (hammer-01), saw (hand-saw), wheelbarrow, planks (plank-stack), bricks (brick-pile1) |
  | beach-2 | fishing rod (fishing-rod-01) |
  | nature | wood (small-wood-pile), stone (rock-03), fibre (grass-11), flowers ×4 (flower-01…04), plant (plant-01) |
  | castle-low-poly | lantern (lantern-01) |
  | noel | gift (gift-01) — **quarantined** in `icons-quarantine/`, not in `public/`, because ART_DIRECTION §8 makes noel gifts festival-only pending Sensei |

- **Kit-built (no pack has them, 8):** turnip, turnip seeds, moonbean, moonbean seeds, empty jar, Jar of Rime, hoe, watering can. They use the same silhouette-first kit and the same pipeline.
- **25 icons in `public/`.**
- **Not produced:**
  - **Mushrooms:** no pack contains one.
  - **Noel lantern:** noel has no hand lantern. Its string-light rendered as a goalpost, so it was dropped.

**Screenshots** (1280×720; zoom 12 = phone default; v1 stills are kept as `*-v1.png`)
- Lineups:
  - Hub day: `s2-lineup-z12.png`
  - Ink off: `s2-lineup-noink-z12.png`
  - Spring held: `s2-lineup-spring-z12.png`
  - Hardest read: `s2-lineup-z16.png`
  - Walk contact: `s2-lineup-walk-z12.png`
- Expressions and postures: `s2-expressions-z9.png`, `s2-expressions-z12.png`, `s2-closeup-expressions-z5.png`, `s2-postures-z12.png`.
- Motion:
  - Consecutive on-twos frames: `s2-swing-strip-z9.png` (0, 67, 120 wind-up, 210 IMPACT, 280 overshoot, 347, 410 settled) and `s2-letgo-strip-z9.png`.
  - Key poses incl. impact t13 and release t66: `s2-actions-z12.png`.
- Moment: `s2-moment-A-z9.png`, `s2-moment-B-z9.png`, `s2-moment-B-z12.png`, `s2-moment-B-close-z6.png`.
- Turntables (8 yaws): `s2-turn-player-z6.png`, `s2-turn-corwin-z7.png`, `s2-turn-wyn-z6.png`.
- Numbers: `s2-stats.json`. Capture with `python3 -I docs/reference/s2/capture_s2.py`.

**Open issues (honest)**
- **Corwin's lantern.** It must be the pack model, so the code builds only the pole and hook plus a `lantern` socket. The lab hangs the asset manifest's `lantern` there, but the Architect's current curation dropped that model, so the stills show the pole and hook without the lantern. It attaches automatically once `lantern` is back in `public/assets/manifest.json`.
- **2 draws per character** (body + ink hull). ART_DIRECTION allows "1 draw (+1 silhouette)". Proposal: the hull doubles as the `actor.xray` occlusion silhouette (same mesh, depth test inverted), so the budget holds.
- **Poses on twos (15/s) is a taste call for Sensei.** `ANIM.poseHz = 0` gives smooth poses. Lab: `&twos=0`.
- **Spring held fog** (y < 0.35 m) softens the lower legs in the Moment. This is world-grade behaviour, not the kit.
- **No unit tests for the kit.** `tests/` is outside my ownership. Suggested tests: tris ≤1,500 per def, bones ≤16, swing keys at t13, and the twos sampler always landing on POSE_KEYS.
- **Icons inherit their pack's LICENSES.md row** (manifest says UNVERIFIED). No public link until that is resolved (D-037).

## v1 (superseded by v2 above; stills kept as `*-v1.png`)

**Built.** `src/render/character/`: a procedural rigid-part chibi kit. One def (data in `defs.ts`) becomes one merged SkinnedMesh with 14 bones (root, hips, spine, head, 2 arms, 2 legs, prop socket, 5 eye-variant bones), every vertex weighted 1.0. That is **1 draw per character**, with one shared material and one shared set of clips. The cast is Wyn, Corwin, Pell, Fen, Oswin and the player, all from WORLD §6. Each changes at least 3 of the 5 levers (height, head shape, hair/hat, prop, idle stance).
- **Clips** (`clips.ts`, timings in `timings.ts`): idle 2.4 s, walk 0.5 s, swing (120/90/200 ms, so 25 ticks with impact at tick 13 at 60 Hz), and "hold to let go" (cupped hands, gaze down).
- **Expressions** (`expressions.ts`):
  - Eyes: open, closed, happy, wide, wet. Each swap is a bone-scale toggle, so it costs 0 draws and needs no rebuild. Each variant has its own brows, and wet adds a doubled highlight, a lid sheen and a tear.
  - Postures: neutral, slumped, lifted, plus lean-in (ART_DIRECTION names it for the Moment).
  - Head tilt: ±12°.
  - These sit as an eased offset layer on top of any clip. `ChibiActor.ts` is the ActorView candidate.
- **`src/render/materials/IslaMaterial.ts` v0**:
  - Shading: wrapped Lambert in 3 soft bands, a tinted shade band, hemisphere fill, rim, felt grain, and a grade (saturation, lift, gain).
  - Fog and haze: height fog plus distance fog, with the horizon colour equal to the fog colour. Lens haze at the top and bottom of the screen.
  - Contact blob mode. Skinning and instancing both work.
  - API: `createIslaMaterial(opts)` is cached per atlas+variant+features, `applyGrade()` and `updateIslaFrame()`. The header lists the uniforms the clock, region and season systems feed, plus the reserved v1 names: `uSeason[8]`, region map, `uFxTable`, `uWave`, `uLamps`.
- **Lab:** `character.html` (second Vite entry), `src/character-lab.ts` (views: lineup, expressions, postures, actions, moment; toggles; game camera FOV 22°, pitch 40°, yaw 45°, zoom = tiles on the short axis measured on the ground). Capture: `python3 -I docs/reference/s2/capture_s2.py` (builds into `/tmp`, never touches `dist/`).

**Cost per character** (measured from the built geometry; "visible" = total − hidden eye variants + the shown set):
| | Wyn | Corwin | Player | Pell | Fen | Oswin |
|---|---|---|---|---|---|---|
| tris drawn (all variants) | 1,849 | 1,900 | 1,625 | 1,844 | 1,949 | 1,812 |
| tris visible | ~1,609 | ~1,660 | ~1,385 | ~1,604 | ~1,709 | ~1,572 |
| height (m, incl. hat/prop) | 0.97 | 1.99 (pole) | 1.08 | 1.14 | 1.43 | 1.04 |
- All six: 1 draw, 14 bones.
- Contact blobs: 1 InstancedMesh for all actors.
- 8-actor CPU (mixer + expression layer + bone matrices): **0.11 ms/frame** on the headless SwiftShader host. That is not a phone number; the low-device ≤1 ms gate still needs a real device.

**Screenshots** (1280×720, no post; zoom 12 is the phone default):
- Cast: `s2-lineup-z12.png`, `s2-lineup-z16.png` (hardest read), `s2-lineup-walk-z12.png`.
- Expressions: `s2-expressions-z9.png`, `s2-expressions-z12.png`, plus a z5 close-up reference (`s2-closeup-expressions-z5.png`).
- Postures and actions: `s2-postures-z12.png`, `s2-actions-z12.png` (3/4 profile: idle, walk, wind-up, impact t13, let go).
- Moment: `s2-moment-A-z9.png`, `s2-moment-B-z9.png`, `s2-moment-B-z12.png`, `s2-moment-B-close-z6.png`.

**For Sensei to pick (D2):**
1. **Moment staging.**
   - **A (spec):** Pell is *wet + slumped*. At the 40° camera the hat hides the face, so only the posture reads.
   - **B (recommended):** Pell looks *up into the first rain*, wet eyes on the camera, while the player leans in with a tilt. The tears read even at zoom 9.
2. **Moment camera.**
   - **Zoom 9** (spec, nearest step): the posture reads, but the eyes are only ~9 px.
   - **Zoom 6 "moment step"** (recommended): the face carries the beat. This would be one extra camera step used only by Moments.
3. **Overall look**: the soft-clay chibi seen in these sheets. Approve it, or ask for a stronger toon band. The band edges are one uniform (`uBandSoft`).

**Open issues (honest):**
- **Over budget.** ~1.4–1.7k visible triangles against ART_DIRECTION's ~800–1,500. Trivial against the 150k scene cap, but the hats, lathes and the 5 face variants (288 triangles, mostly hidden) are where to cut if needed.
- **Player contrast.** The coat `#c9654f` against grass `#7fae5c` is **1.49:1** by luminance (path 1.95, sand 2.62, soil 1.77). ART_DIRECTION §6 says ≥3:1, so the current token fails on its own terms. Options: a darker coat value, the cream scarf as a light accent (already present), or relying on the rim plus the `actor.xray` silhouette. This needs a token decision.
- **Face-camera cheat.** Every head is pitched −8° (`FACE_CAMERA`) and the eyes sit on the head's equator so faces read from 40°. Hats still shade faces when a character looks down.
- **IslaMaterial v0 gaps.** No shadow-map sampling (actors use blobs, as ART_DIRECTION §3.5 plans), no region-map or `uSeason` lookup, and procedural grain instead of the cloud-noise fetch.
- **Moment-staging reads not yet checked by eye.** Re-shoot the Moment on a phone, and capture at DPR 1.5.
- **Data not yet in its final home.** The timings live in `render/character/timings.ts` until `data/actions.ts` exists. Tool props for the player sit on the prop bone (hoe only); more tools need either variant bones or a separate socket mesh (+1 draw).
- **No unit tests for the kit**, because `tests/` is outside my ownership. The obvious ones are triangle and bone budgets per def and the swing tick timing.
- Postures are named neutral/slumped/lifted per the task, while ART_DIRECTION says upright/slump/lean-in. Both are present; the names need reconciling.
