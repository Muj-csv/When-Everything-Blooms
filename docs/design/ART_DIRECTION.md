# ART_DIRECTION.md — Isla (Phase 1, Round 3)

Owner: Artisan. Status: PROPOSAL to Sensei. Art direction, camera choice and cultural dressing are Sensei's calls. Binding inputs: Chief Architect rulings R-03 to R-07, R-10, R-11. Nothing here starts production code.

## 1. Identity
**Statement.** Isla is a keepsake diorama of a forgotten island at golden hour: soft toy-like forms in sun-faded colour, wrapped in sea haze. As you restore it, colour returns one region at a time.

**Mood keywords.**
- **Sun-warmed**: warm cream key light, cool violet shadows (never black).
- **Weathered**: environment saturation capped at ~0.6; coral-stone, driftwood, moss.
- **Hushed wonder**: mist pockets, haze hiding the world edge, a few glowing mystery objects. Mystery is shown with light, not darkness.

**What we refuse:** default PBR grey shadows, black outlines, resort-primary colour everywhere, flat terrain under detailed props, static lifeless scenery.

## 2. Restoration as colour
- Each restoration region has `bloom` 0..1. It is **sim state** (saved). The renderer only animates a mask texture (1 texel per 8x8 tiles, bilinear; independent of the 16x16 render chunks).
- Unrestored: saturation x0.4, mist +0.35, cooler grade. Restored: full grade. Transition is 2.5 s, radiating from the restored object (60 ms stagger per ring, max 5 rings). Reduced motion: 450 ms crossfade.
- Cost: one texture fetch inside `IslaMaterial`. No extra draw calls.
- **Concept-specific signal on top of the colour mask** (the core systems stay concept-agnostic):
  - Pasintabi (recommended): a **fog ring** around the unrestored area. It uses the same mist term, with the radius driven by `bloom`. It is the phone-cheap progress signal named in R-01.
  - Keeper of Small Weathers: frozen-season tint plus snowAmt falling as regions thaw.
  - Low Tide Post: tide-line and wet-dry offsets plus lamp glow at restored piers.
- The first Repair (0.3, ~15-20 min in) must be visible from the default zoom: the bloom is the reward. The "Remember" card is a DOM card over a still renderer.

## 3. Asset sets (consistent with ASSETS.md and R-10)
| Set | Packs / items | Rules |
|---|---|---|
| **Core** | nature; beach-2 (curated: palms, docks, boats, stilt cabins, shops, coral, seaweed, fishing gear, tables); castle-low-poly (houses, windmills, fountain, lanterns, flags, wall ruins; re-tinted); construction (hand tools, wheelbarrow, ladder, planks, sacks; re-tinted); street-furniture (picket fences, mailbox, planter, street light, bench, hedges: selective) | Every model goes through the remaster and `IslaMaterial`. |
| **Conditional** | noel (only if the concept has snow; ice caves become a grotto, string-lights become festival lanterns year-round); medieval-dungeon (region-only: ruin interiors and caves, mossy lifted variant for surface ruins); golf fences + flowery arch + a few plateau blocks as set pieces; candy-shop (held items and icons only); beach resort items (deck chairs, umbrellas, rings) held for a late "island reopens to visitors" milestone | Needs a DECISIONS.md entry before use. |
| **Quarantined** (R-10) | cardboard (props only; no characters); fall-guys (hot-air balloons and beach toys, event dressing only, **renamed in the manifest, no "fall-guys" string anywhere**); casino (fortune wheel, dice, cards for a festival); street vehicles/signs/barriers; construction power tools and container; castle weapons/siege | Not copied to `public/`. Festival use needs Sensei sign-off and a licence-ledger row. |
| **Excluded** (R-10) | the three cardboard box-head characters; anything with a logo (the two Amazon-logo robots); any asset without a verified licence in public builds | Never shipped. |

**Golf blocks: my disagreement with ASSETS.md.** ASSETS.md lists the 78 modular blocks as the cliff system. I recommend **terrain generated in code in their style** (green top, rounded 0.08 m dark lip, warm earth sides with 2-3 strata bands, baked AO). Reason: the blocks carry mini-golf rails and holes, and their footprints (e.g. 2.9x4.3, 6.5x5.2) do not snap to the 1 m tile grid. Generated terrain stays on the grid, is one draw call per chunk, and takes season tint and snow for free. The blocks remain usable as occasional set pieces. This is a recommendation; the Chief Architect decides it in DECISIONS.md.

## 4. Atlas remaster recipe (data in `content/atlas-remaster.ts`; Architect's pipeline applies it)
Facts: each pack has one gradient-swatch atlas (512^2; noel 1024^2) and one material per file. There are 52 unique images (4.0 MB) across 677 GLBs. The pipeline dedupes **by content hash**, not by pack, then applies this recipe, then bundles.

| Pack | HSV target (S / V) | Targeted recolours | Variants |
|---|---|---|---|
| nature | 0.45 / 0.66 | none | spring, summer (base), autumn (green strips to ochre/orange), winter (if snow) |
| beach-2 | 0.45 / 0.70 | resort primaries damped (deck chair, umbrella) | none |
| castle | 0.42 / 0.68 | blue/red roofs to terracotta `#c8714f` and weathered sea-green; slate stone to coral-stone `#d9c4a3` | none |
| construction | 0.42 / 0.66 | safety orange to wood `#a8754a`/ochre | none |
| street-furniture | 0.40 / 0.66 | metal greys warmed | none |
| noel (conditional) | 0.40 / 0.70 | downsample 1024 to 512 | winter |
| dungeon (conditional) | 0.35 / 0.45 | none | dark (underground), lifted mossy (surface ruins) |
| terrain (new, ours) | per tokens in section 6 | n/a | spring/summer/autumn/winter |

- Each pack also gets an optional **R8 emissive mask** (windows, lanterns, braziers).
- Output: `models/<pack>/atlas.<variant>.webp`, with hash and variant list in the manifest.
- **Budget:** base-season atlases on first load <= 0.6 MB WebP total. Other seasons and the dungeon variant are lazy-loaded.
- Textures use LinearFilter plus mipmaps (the gradients are smooth; no bleeding at 512^2).
- **Acceptance:** golden-sheet test. Render each core pack's contact sheet through pipeline + `IslaMaterial` at the "day" grade. Mean S and V must be within +/-0.05 of target. Sensei signs off the sheets.

## 5. IslaMaterial spec
One factory: `createIslaMaterial({atlas, variant, defines})` in `render/materials/IslaMaterial.ts`. It is the **only path** by which a mesh gets a material. Base is `MeshLambertMaterial` plus `onBeforeCompile`. One instance per atlas (~10-15). Shared uniform objects (time, grade, wind, bloom) are referenced by all instances, so a frame update is O(1). Terrain, crops, characters and the dither use it via `#define`s. The typed `IslaMaterialParams` contract and one GLSL chunk per feature keep a future WebGPU/TSL port small.

| Feature | Technique | Phone cost |
|---|---|---|
| Soft toon light | wrapped Lambert (`n.l*0.5+0.5`), 3 soft bands via smoothstep (softness 0.08; not hard cel) | ~6 ALU/frag |
| Tinted shadows | shade band and shadow lerp to `shadow.tint` (35%), never black | ~2 ALU |
| Hemisphere fill | sky/ground colour by `normal.y` from the grade table | ~3 ALU |
| Grading | uniforms `lift`, `gain`, `saturation`, `warmth` at the end of the fragment shader | ~8 ALU |
| Restoration colour mask | 1 fetch; lerps sat 0.4 to 1.0 and mist 0.35 to 0 | 1 tex |
| Mist | height fog (y<0.6) plus edge fog from island centre, `max()` of both. Custom, not three's linear depth fog | ~6 ALU |
| Cloud shadows | 128^2 tiling noise scrolled by wind, multiplied into key light (0.85-1.0) | 1 tex |
| Wind sway | vertex bend `(localY/h)^1.6 * swayAmp * sin(t*f + phase(worldPos))`; `_SWAY` attribute baked by the pipeline. **Also in the depth material**, so shadows move with the foliage | ~10 ALU/vert |
| Wet / snow | `wetAmt`: V -15%, S -10%, small glint. `snowAmt`: whiten where `worldNormal.y>0.65` with noise breakup (works on every pack) | ~5 ALU |
| Emissive windows | mask x `nightGlow` x `#ffc86b` | 1 tex |
| Occluder dither | Bayer 4x4 discard on a **per-instance fade attribute** (InstancedBufferAttribute; BatchedMesh data texture, verify in r186). Depth material ignores fade, so shadows stay solid | ~4 ALU, flagged objects only |

**Outlines:** none global. The targeted interactable gets an inverted-hull rim only (1-3 draws). An outline means "you can act on this".

**Hard conditions.**
- Compiles on Mesh, InstancedMesh, BatchedMesh and SkinnedMesh in r186.
- Permutations are enumerated and pre-compiled with `renderer.compileAsync` behind the loading screen. Gate: first-frame hitch <= 50 ms.
- No slower than stock `MeshStandardMaterial` at DPR 1.5 on the low device.
- Shader programs <= 4: Isla, water, sky, silhouette/rim.

**Time-of-day grade** (plain numbers in `data/lighting.ts`; Day 1 starts 15:00 per R-08):
| Key | Sun colour / int. | Shadow tint | Sat | Mist | Sky top to bottom |
|---|---|---|---|---|---|
| dawn 06:00 | `#ffd9b8` / 1.6 | `#6a5a8a` | 0.85 | `#f1dfe0` heavy | `#9fb8d8` to `#f6cfb8` |
| day 10:00-15:00 | `#fff0cd` / 3.0 | `#4b4f7a` | 1.0 | `#e6efe9` light | `#c5e9e2` to `#f4ecd2` |
| golden 17:00 | `#ffc98f` / 2.4 | `#5a4a7a` | 1.05 | `#f6dcc0` | `#f2c49b` to `#fbe2c0` |
| dusk 19:00 | `#e89a8a` / 0.9 | `#3a3a6a` | 0.8 | `#a98fb0` | `#4a4f8a` to `#d89a9a` |
| night 21:00+ | `#9bb7ee` / 0.55 | `#262a50` | 0.65 | `#3a4570` | `#1f2a55` to `#5a5a8a` |
Hemisphere fill follows the same keys. Weather offsets (post-0.3): rain sat -0.15, gain -0.1, wet 1; overcast cloud-shadow 0. Seasons are post-0.3 (no seasons in 0.3 per R-08) and change **overnight** during sleep, never as a visible morph.

**Shadows.** One directional map, frustum fitted to the visible ground and texel-snapped (no shimmer). Mid 1024 PCF, High 2048, Low off (blob shadows only). Casters are flagged in the manifest (trees, buildings, actors, large props). Grass, crops and small props never cast. Baked vertex AO at cliff bases.

**Quality tiers** (auto-detect over the first 3 s, user-overridable). No post-processing on phones (R-06).
| | Low | Mid (target) | High |
|---|---|---|---|
| DPR cap | 1.0 | 1.5 | 1.5 desktop up to 2.0 |
| Shadow map | off, blob only | 1024 | 2048 |
| Wind | grass only | all | all |
| Particle cap | 40 | 120 | 300 |
| Point lights | 0 | 2 | 4 |
| Visible actors | 6 | 8 | 8 |

## 6. Tokens (primitive to semantic)
60-30-10: 60% ground, foliage, sea; 30% structures; 10% accents. Environment sat <= 0.6; accents <= 0.8. No `#000` or `#fff` in the world.
| Token | Hex | Role |
|---|---|---|
| `sea.deep` / `sea.shallow` / `foam` | `#2f6f7a` / `#5fc4c0` / `#f4f1e4` | water |
| `sand` / `sand.wet` | `#e8d3a5` / `#c9b07f` | beach |
| `grass` / `.light` / `.shade` | `#6fa255` / `#9cc26a` / `#4d7d4a` | ground |
| `earth` / `earth.dark` | `#9b6a42` / `#6b4630` | cliffs, paths |
| `soil.dry` / `soil.wet` | `#7a5236` / `#3f281b` | tilled tiles |
| `wood` / `wood.dark` | `#a8754a` / `#6e4a33` | structures |
| `coralstone` / `stone.shade` | `#d9c4a3` / `#9c8f86` | ruins, walls |
| `terracotta` / `thatch` | `#c8714f` / `#d6b36a` | roofs |
| `accent.hibiscus` / `.ube` / `.calamansi` / `.lantern` | `#e8606b` / `#8a6cc4` / `#b9d65a` / `#ffc86b` | accents |
| `shadow.tint` | `#4b4f7a` | day shadows |
| `interact.ink` / `interact.cream` | `#3a2a3f` / `#fff4d6` | **reserved** for the interaction ring and rim only |
| `actor.xray` | `#2b2545` | player silhouette only |

## 7. Camera (R-03: decided by S1; Sensei picks; a tie goes to orthographic)
One `IsoCameraRig`, both projections built, `?cam=ortho|persp`, pitch as config.
**Candidates (4 screenshot pairs, same framing, same dressed chunk, blind-labelled A-D):**
| | Projection | Pitch | Yaw |
|---|---|---|---|
| A | Perspective 20 deg vertical FOV (default candidate) | 40 | 45 |
| B | Perspective 20 deg | 35 | 45 |
| C | Orthographic | 40 | 45 |
| D | Orthographic | 35 | 45 |
- **Zoom** = visible tile width, solved on the short screen axis. Phone portrait 9 / 12 / 16 tiles; desktop 14 / 20 / 28. Three discrete steps, eased `1-exp(-dt*8)`; pinch and wheel both work.
- Perspective at 20 deg puts the camera ~2.6x further out than a 50 deg camera: derive near/far tightly from the zoom step to protect depth precision on cliffs and the 0.04 m soil lift.
- Fixed yaw. Follow target leads 0.6 tiles, critically damped, dead-zone 0.5 tiles. 90 deg snap rotation is a later accessibility option.
- Interiors are separate scenes (fade through `mist`, 450 ms), so roofs never need lifting.

**S1 screenshot test: what Sensei must see.** Per candidate, at phone portrait and desktop:
1. Default zoom on a dressed area with trees, a cliff edge, tilled rows and the player.
2. The player behind a grove (occlusion on and off).
3. Close zoom on a terrace edge with the targeted tile ring.
4. The 80x64 greybox full-island view in haze.
Alongside: 200 scripted tap-picks on terrace edges (0 mis-picks), no shadow shimmer while walking, no z-fighting on soil, p95 frame time and draw calls per candidate. Sensei's pick is logged in DECISIONS.md.

## 8. Occlusion (R-04)
- **Player silhouette** (`actor.xray` at 55% alpha, `GreaterDepth`, +1 draw) is built in S1.
- **Per-instance dither-fade** built in S1. It uses a constant stencil of tile offsets toward the camera (about 20 `occ` grid lookups, <= 0.2 ms CPU), not raycasts. Fade to 35% over 200 ms, back over 300 ms. Shadows stay solid.
- **Ship rule:** both ship in 0.3 if S1 passes its frame-time gate (dither <= 0.5 ms GPU on the mid phone, draw calls unchanged while fading). Otherwise silhouette only.
- **Fallback for silhouette-only:** the target ring and the tile cursor render with depth test off, so the hoe target is never lost. Keep groves and tall props off crop rows in level design.

## 9. Procedural terrain, water, sand, soil, crops
All use `IslaMaterial` with a small `terrain` atlas in the same swatch format.
- **Terrain.** Integer heights in 0.5 m steps. Per 16x16 chunk one merged BufferGeometry (1 draw). Top colour from a **ground-type DataTexture** (1 texel per tile), bilinear, plus +/-4% low-frequency value noise. Grass blades: nature `grass-0x` instanced at 1-3 per tile (Mid), with player push (0.8 m radius uniform).
- **Sand.** `sand` blends to `sand.wet` within 1.2 m of the waterline (shore-distance texture from the tile map), plus sparse instanced shells.
- **Water.** One plane at y=0 running into haze. Colour from the shore-distance texture (no depth pre-pass): `sea.shallow` to `sea.deep` over 0-4 m. Stepped foam band at distance 0.15-0.3, breathing with `sin(t*1.2 + d*20)`. Swell +/-0.03 m plus scrolled noise glints. No reflections.
- **Tilled soil.** Instanced tile raised 0.04 m with 3 furrow ridges (~40 tris), so it reads by shape. Dry `#7a5236` (2.26:1 vs grass). Wet `#3f281b` (2.02:1 vs dry, 4.56:1 vs grass) plus a sparse sheen-glint pattern. Wet returns to dry overnight.
- **Crops.** Code recipes (stem, 2-tri leaf, 1-subdivision icosphere fruit), <= 150 tris per stage, one InstancedMesh per crop-stage. Five stages: seed mound, sprout, young, mature, ripe. Silhouette and height grow ~30-40% per stage. **Ripe** adds a fruit/flower above the leaf line, a ready bounce, and a sparkle. Pasintabi crop options: kamote, ube, calamansi, pechay, talong, palay.

## 10. Character kit (R-07)
- **Procedural rigid-part chibi** built in code, **one SkinnedMesh** (every vertex weight 1 to its part bone), 8-10 bones (<= 16 incl. tool sockets), ~800-1,500 tris, 1 draw (+1 silhouette). No AI-generated characters. CC0 rigged base is the fallback **only after its licence is verified**, through the same `ActorView`. S2 criterion: if ours averages < 4/5 on "feels good" from 3 friends, switch.
- **Proportions:** ~1.1 m tall, head ~42% of height, chunky feet, no fingers, dark oval eyes with a highlight, no outlines. Verify door height (~1 m est.) against the castle houses in S1/S2.
- **Parts:** head, hair (data-driven shape), torso, 2 arms, 2 feet, hat/hand sockets. Variants (villagers, outfits) are data: part shapes plus palette slots. Animals reuse the kit.
- **Timings live in data** (`data/actions.ts`, `{durationTicks, impactTick}`). The sim applies the tile change at `impactTick`; animation never drives gameplay. Clips are generated from code keyframes into `content/anims/*.json`.
| Clip | Timing | Phase |
|---|---|---|
| idle (breath bob, blink) | 2.4 s loop | 0.3 |
| walk / run | 0.5 s / 0.36 s cycle | 0.3 |
| hoe/till swing | 120 ms anticipation, 90 ms strike (impact at tick 13 at 60 Hz), 200 ms recover | 0.3 |
| water | 600 ms | 0.3 |
| plant / harvest | 450 ms + 300 ms pop | 0.3 |
| carry, sit, sleep | loops | later |
| fish, emotes | 400-700 ms | later |
- Max **8** animated actors on screen (R-07). Mixers tick only for visible actors. S2 pass: 1 player + 7 clones, mixer + skinning <= 1 ms CPU on the low device.

## 11. The "alive" layer within R-05
Ambient layer at Mid: **<= 6 draw calls, <= 1.5 ms GPU** (cap 10 on High). Every effect carries information or is shader-only.
| Effect | Says | Technique | Draws |
|---|---|---|---|
| Wind sway (grass, crops, palms, flags) | wind and weather | in `IslaMaterial` | 0 |
| Cloud shadows | passing time | noise in key light | 0 |
| Water foam, glints, swell | shore | water shader | in water draw |
| Butterflies (day) / fireflies (night, mist zones) | restored area / mystery spot | one instanced set, vertex flap | 1 |
| Chimney smoke | someone lives here | 6 instanced puffs per occupied chimney | 1 |
| Night glow | home, interactable | emissive mask + additive billboards | 2 |
| Seagulls (post-0.3) | coast | 6-10 V-meshes on Bezier paths | 1 |
| Restoration bloom | progress | mask lerp | 0 |
Draw-call allocation at Mid, default zoom, ~6 visible chunks: terrain 6 / props ~18 / grass + crops ~10 / water + sky 2 / actors + silhouettes 8 / ambient 6 / ring + rim 3 / shadow pass ~20 = **~73 of 80** (R-05 target; 150 hard). Grass density drops before draw calls rise. Any new effect must name the bucket it draws from.

**Reduced motion** (`prefers-reduced-motion` or the in-game "Calm motion" toggle):
| Effect | Reduced |
|---|---|
| Wind | 30% amplitude, slower |
| Butterflies, birds, leaves | static or off |
| Foam, swell | static band, no swell |
| Restoration bloom | 450 ms crossfade |
| Ripe bounce | removed; static sparkle icon kept |
| Camera | no lead, no nudge or shake |
| Interaction ring | appears instantly |
| Occluder fade, day/night | kept (functional, slow) |

**Motion tokens:** `dur.micro` 100 ms, `dur.short` 200, `dur.medium` 300, `dur.long` 450, `dur.bloom` 2500 (world event, non-blocking); `ease.enter` (0,0,.2,1), `ease.exit` (.4,0,1,1), `ease.standard` (.4,0,.2,1), `ease.pop` (.34,1.56,.64,1, harvest only); stagger 60 ms max 5; ambient periods 2-6 s with random phase.

## 12. Readability and accessibility (measured failures and fixes)
| Failure (measured) | Fix |
|---|---|
| Cream highlight on sand 1.30:1, on grass 2.67:1 | **Dual-tone ring** `interact.ink` outer 3 px + `interact.cream` inner 2 px; min 3.75:1 across 8 grounds (grass 4.41, sand 9.03, soil 6.21, roof 3.75, sea 6.41, night grass 8.77) |
| Ripe red vs leaf 1.02:1 (colour-only) | Shape cue (fruit above leaf line) + bounce, or a static sparkle under reduced motion |
| Wet vs dry soil 1.56:1 | `soil.wet #3f281b` (2.02:1) + sheen-glint pattern + furrow geometry |
| Player lost behind props | `actor.xray` silhouette: 4.80:1 on grass, 4.08:1 on roofs |
| UI muted on cream 4.47:1 | Darken to `#647060` |
| Pocket World tip text 4.25:1 | Darken if reused |
- Targets: 4.5:1 text, 3:1 UI and large text. Never colour alone for crop state, wetness or interactables.
- Touch targets >= 44 px; no colour-only state in the DOM UI.
- Colour-blind check (deuteranopia, protanopia) on all season palettes and crop stages before 0.3.
- Rule: loudest elements are the player, interactables, ripe crops, lit windows at dusk. The environment must never out-shout them.

## 13. Optional cultural dressing (only if Sensei picks Pasintabi; R-11 applies)
- Fictional island, unnamed lowland region. Community harvest fiesta, no religious mechanics. Terraces are not presented as Ifugao heritage. Sensei validates every Tagalog line and the World Designer's culture checklist; every playtest asks "did anything feel fake or touristy?".
- **Dressing set:** coral-stone ruins (recoloured castle atlas), capiz-shell window glow (emissive mask, warm-white `#fff4d6`), parol-style lanterns from the noel string-light models (festival only), banig-weave pattern as a UI and cloth texture, crops from section 9.
- **Hero model for 0.3 (R-08):** bahay kubo (one new model: stilted frame, thatch roof). Fallback: the beach-2 stilt cabin re-roofed with `thatch`.
- Reference-inspired only; no copied designs. Cost: 0 draws beyond the normal prop budget.

## 14. Open questions for Sensei
1. Camera pick after the S1 screenshots (section 7).
2. Seasons model post-0.3: snow (noel core) or wet/dry (noel conditional).
3. Cultural dressing yes/no (follows the concept pick).
4. Golf blocks: confirm generated terrain in their style (Chief Architect logs it).
