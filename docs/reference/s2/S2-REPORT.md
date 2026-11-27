# S2 report: character kit + IslaMaterial v0 (Artisan, 2026-11-27)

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
