# Architect Response to Artisan — Round 2 (Challenge)
Session isla-phase1-20261127-0042 · 2026-11-27 · Everything here is RECOMMENDED. Camera and art direction go to Sensei.

## Corrected numbers (Chief Architect measurement, used throughout)
All 677 GLBs = 25.5 MB. Embedded images = 18.3 MB (72%), but only **52 unique images = 4.0 MB**, so **14.3 MB (56%) is truly duplicated**. This corrects both of us. Artisan's "saves ~18 MB / ~0.3 MB of atlases" counts the unique images as waste. My "11 unique images / 64% duplicate" covered only in-scope files and counted every embedded byte as a duplicate. Pipeline consequence: **dedupe by content hash, not by pack**, because some packs carry several images.

## (a) The Artisan's position, fairly stated
- The identity is a sun-faded "keepsake diorama". It is unified by **re-grading each pack's gradient atlas at build time** (zero runtime cost), not by editing geometry.
- **One shared `IslaMaterial`** (Lambert + `onBeforeCompile`) provides 3 soft bands, tinted shadows, in-shader time-of-day grading, mist, wind, snow/wet, emissive windows, the restoration colour-return mask and the dither. There is no post pass on phones.
- **Camera:** perspective, 20° vertical FOV, 40° pitch, fixed 45° yaw, zoom expressed as visible tile width. Ortho is an acceptable fallback; she states this as a soft preference.
- **Occlusion:** tagged occluders dither-fade to 35%, the player always has an x-ray silhouette, and interiors are separate scenes.
- **Characters:** procedural chibi parts merged into one rigid-skinned `SkinnedMesh` (~8–10 bones, 1 draw call), with a CC0 rigged base as fallback and no AI-generated characters. Her measured readability fixes (dual-tone ring, shape-based ripeness, wet-soil sheen) I **accept wholesale**.

## (b) + (c) Tensions, responses and resolutions

### 1. Camera projection — **Modify** (adopt her perspective as the default)
**Reasoning:** My case for ortho was engineering convenience, and it does not hold up.
- Picking already intersects the ray with the planes `y = h`, and that works the same for a perspective ray.
- Shadow fitting becomes a 4-corner unproject of the visible ground trapezoid.
- `IsoCameraRig` already hides the camera type. "Zoom = visible tile width" maps to distance in perspective and to frustum size in ortho, behind one API.

Two real costs remain:
- At 20° the camera sits about 2.6× further away than a 50° camera would. Near and far must be derived tightly from the zoom step, to protect depth precision on cliffs and on the 0.04 m tilled-soil lift.
- Phone portrait has the narrower horizontal FOV, so camera distance must be solved from tile width on the short axis.

**Resolution:** the default is `PerspectiveCamera(20°)`, pitch 40°, yaw 45°. Keep a `?cam=ortho` debug toggle.
**Spike:** frame both modes identically at 3 zoom steps, on phone portrait and on desktop. Pass if 200 scripted taps on terrace edges give 0 mis-picks, there is no shadow shimmer while walking, and there is no z-fighting on soil. Screenshots go to Sensei (A9 #4), and his pick is final.

### 2. Occlusion — **Modify** (ship both in the MVP, with three engineering amendments)
**Reasoning:** We already agree on the technique. My R1 deferred the dither to "later", but her readability case justifies shipping it in the first friend build. Three amendments:
- **(i) No per-frame capsule or mesh raycasts.** With a fixed yaw, the set of tiles that can hide the player is a **constant stencil of tile offsets toward the camera**, scaled by occluder height. Checking it means ~20 lookups in the `occ` grid. `occluder` stays a manifest field.
- **(ii) Fade must be a per-instance attribute.** Use an `InstancedBufferAttribute` for `InstancedMesh`, and the per-instance data texture for `BatchedMesh` (verify r186 support in the spike). Otherwise one fading tree un-batches its whole chunk.
- **(iii) Dithered objects keep their full shadow.** The depth material ignores fade, so shadows don't flicker as the player passes.

The silhouette applies to the player only and is drawn after opaques, for +1 draw call.
**Spike:** run a scripted walk through the densest grove. Pass if the player is never fully hidden in frames sampled every 250 ms, the occlusion update takes ≤ 0.2 ms CPU, and the draw-call count does not change while objects fade.

### 3. Phone budget — **Modify** (one table: her 150 becomes my hard limit)
**Reasoning:** Neither number is wrong. They belong in different rows: **≤ 80 draw calls is the target** (shadow pass included), and **150 is the hard limit** no friend build may cross. Her full design fits 80 when the parts are counted honestly:

| Item | Draw calls |
|---|---|
| Terrain chunks | 4–6 |
| Props (chunk × pack) | 20–24 |
| Crops | ~8 |
| Actors | ~6 |
| Water + sky | 2 |
| Ambient (her own cap) | ≤ 10 |
| Ring/rim | 2–3 |
| Shadow casters | ~20 |

We already agree on ≤ 150k triangles. The **≤ 5 MB first download** stands and is now easier to hit: the island's share of the 4.0 MB of unique images is under 1 MB, even with season variants.
**Resolution:** one budget table in ARCHITECTURE.md, owned by me. Her ambient layer (≤ 10 calls, ≤ 1.5 ms GPU) is a named sub-budget within it.
**Spike:** run `?bench` at Mid tier on the low reference device and log `renderer.info` per pass. If 80 is missed, the report gives the cost of each feature and Sensei chooses what to drop. No silent cuts.

### 4. Atlas remaster + `IslaMaterial` ownership — **Modify** (one pipeline; I own the code, she owns the data and the look)
**Reasoning:** Two scripts rewriting the same GLBs would break the one-agent-per-file rule. So there is one staged pipeline: `scan → curate → strip + hash-dedupe → remaster → bake scale/pivot → bundle → compress → manifest`.
- **I own** the pipeline code, the manifest and CI validation.
- **Artisan owns** `content/atlas-remaster.ts` (HSV targets, swatch-recolour rects, season variants, emissive masks) and signs off on the output atlases visually.
- The image ops need a build-only image library (e.g. `sharp`), which needs a DECISIONS.md entry.

**How `IslaMaterial` fits my render layer:** it is one factory in `render/materials/`, the **only** path by which a mesh gets a material, and it takes 1 of my ≤ 4 custom shaders (Isla, water, sky, silhouette/rim). Terrain reuses it. Four conditions:
- **(i) Shared uniform objects** (time, grading, wind, bloom) are referenced by all ~10–15 material instances, so a frame update costs O(1).
- **(ii) Tier features are `#define`s.** The permutation list (static / instanced / batched / skinned × sway × dither) is enumerated and **pre-compiled with `renderer.compileAsync` behind the loading screen**, so there are no first-sight shader hitches on phones.
- **(iii) Wind sway also runs in the custom depth material**, or shadows stay rigid while the trees move.
- **(iv) Restoration progress is sim state** (`regions[id].bloom`, saved). The render layer only animates the mask texture, so the mask's resolution (her 8×8 tiles) is independent of my 16×16 chunks.

**WebGPU:** `onBeforeCompile` string patches do not port to `WebGPURenderer`; a port to TSL/NodeMaterial is a rewrite. To keep that rewrite small: a typed `IslaMaterialParams` contract and one GLSL chunk per feature. A future port then touches one module plus its chunks, not 500 assets. WebGPU stays ASSESS until Phase 5.
**Spike:** render the same scene with `IslaMaterial` and with stock `MeshStandardMaterial`, measuring GPU ms at DPR 1.5 on the low device. Pass if `IslaMaterial` is no slower than Standard (her claim). Also log the shader program count and require the first-frame hitch after load to be ≤ 50 ms.

### 5. Character tech — **Maintain the interface; Defer to Artisan on content**
**Reasoning:** This tension mostly dissolves. Her rigid-skinned chibi **is** a `SkinnedMesh` driven by `AnimationClip`s, and her CC0 fallback takes the identical path. So `SkinnedMesh` + `AnimationMixer` support is needed either way, and `ActorView` stays as designed; the sim never sees bones. What my side requires:
- a skinned `IslaMaterial` permutation;
- clips stored as data (`content/anims/*.json`, generated from code keyframes);
- ≤ 16 bones per character, with socket bones for held tools;
- mixers ticked only for on-screen actors;
- **≤ 8 animated actors visible**, since each costs 1 draw call plus 1 shadow draw.

**Spike:** 1 player plus 7 clones cycling idle, walk and swing. Pass if mixer + skinning update takes ≤ 1 ms CPU on the low device. If animation quality stalls by the end of the spike, switch to the CC0 base behind the same `ActorView`, with no architecture change.

## One Phase 2 render spike settles all five
**Scene:** her test scene (1 terrain chunk + sea, re-tinted castle house, 20 nature props, dock, chibi) plus 7 NPC clones.
**Toggles:** `?cam=ortho|persp`, `?mat=isla|std`, `?tier=low|mid|high`, `?bench`.
**Evidence:** screenshots, plus p50/p95 frame time, draw calls and program count on the 3 reference devices. The results go to Sensei together with the camera decision.
