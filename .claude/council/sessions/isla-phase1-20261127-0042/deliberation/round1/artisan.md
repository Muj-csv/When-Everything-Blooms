# Artisan Position — Isla Art Direction (Phase 1, Round 1)

Author: Artisan (Art Director / Graphics Engineer lens). Date: 2026-11-27.
Evidence base: CLAUDE.md, session.md, 01-game-brief.md, ASSETS.md, all 12 contact sheets (viewed), Pocket World `Game.ts` / `Models.ts` / `CameraRig.ts` / `styles.css`, plus my own read-only inspection of the 677 `.glb` files (scripts in `/tmp/artisan/`, assets untouched).

---

## Core recommendation

Make Isla a **"sun-faded keepsake diorama"**: every pack goes through **one shared, cheap custom-lit material** that keeps each pack's gradient atlas, and colour grading happens **inside that material** rather than in post-processing. **Restoration is shown by colour**: a region starts misty and muted and regains full colour as the player restores it. Characters are **procedural rigid-skinned chibis built in code** (one draw call each), and the camera is a **fixed 45° yaw, narrow-FOV perspective** that fades occluders with a dither.

## Key argument

My inspection found something ASSETS.md does not mention. Every pack's "soft gradient" look comes from **one 512² gradient-swatch atlas per pack**, with UVs placed on gradient strips. There are no vertex colours and only one material per file. Beach, castle, nature, noel and fall-guys even share the **same atlas layout**. So the unification lever is the **atlas, not the geometry**. A build-time "atlas remaster" step (HSV-normalise each pack, recolour castle roofs to terracotta and construction's safety-orange handles to wood, make seasonal variants of the nature atlas) re-skins hundreds of models at **zero runtime cost**. One shared `IslaMaterial` then adds the identity on top: wrapped soft-Lambert in 3 bands, tinted (never black) shadows, a height/sea mist, in-shader time-of-day grading, wind sway, snow/wet coverage, and drifting cloud shadows. It costs less than the packs' default `MeshStandardMaterial` and needs **no full-screen post pass on phones**.

This is also a big load-time win. **72% of the 25.5 MB of .glb data (18.3 MB) is the same atlas embedded again in every file.** If we strip textures during the copy and load ~10 shared atlases (~0.3 MB), the download drops to roughly 7 MB of geometry.

What stops this looking like a generic asset-store game is not polish. It is three choices those games never make: (1) **colour as the restoration progress bar**, (2) **a disciplined, art-directed palette and light** (warm key light, cool violet shadows, haze that hides the island edge), and (3) **a culturally specific dressing layer** (an option for Sensei: coral-stone ruins, capiz-shell window glow, parol lanterns, Filipino crops).

## Risks if ignored

- **Visual hierarchy breakdown / brand fragmentation.** If each pack keeps its own PBR material and saturation (measured mean S: beach 0.52, dungeon 0.29 with V 0.40, construction tools in safety orange), the island reads as a kit-bash. Toy-blue castle roofs next to resort deck chairs next to black-violet dungeon stone, with no single light, produce "asset-store soup" and the squint test fails.
- **Accessibility failure in gameplay readability.** Measured: a cream highlight on sand is **1.30:1**, ripe-red crop on leaf-green is **1.02:1** luminance (colour-only cue, invisible to red-green colour-blind players), and wet vs dry tilled soil is **1.56:1**. A farming game in which you can't tell what is watered or ripe is broken, not just ugly.
- **Phone performance / design-system debt.** Post-processing outlines, EffectComposer grading, many real point lights or `PCFSoftShadowMap` at 2048² will miss 60 fps (or even 30 fps) on mid-range phones. Retrofitting a shared material after hundreds of props are placed with ad-hoc materials and scales is a rewrite.

## Dependencies on other agents' domains

- **Architect:** asset pipeline script (copy subset → strip embedded textures → remaster atlases → manifest); one material factory that every loader goes through; a quality-tier system (Low/Mid/High) with auto-detect; InstancedMesh per model ID; a tile "ground-type" DataTexture and a "shore distance" texture produced from map data.
- **Game Designer / Story:** whether winter has **snow** (noel set) or the island uses **wet/dry/typhoon** seasons (changes which packs are core); the restoration region list (drives the colour-return mask); crop list (Filipino crops are my suggested option); the villager roster (drives the character kit).
- **Tuner / Performance:** confirm budgets on a real mid-range Android (target: ≤150 draw calls, ≤150k visible tris, 1 shadow map, DPR ≤1.5). Validate the dither-fade and rigid-skinning costs in a Phase 2 spike.
- **Advocate (a11y/UX):** sign off on dual-tone interaction ring, non-colour ripeness cue, reduced-motion mapping, colour-blind check of the season palettes.
- **Scout:** verify licences of any CC0 rigged-character fallback (e.g. KayKit / Quaternius; I believe they are CC0 but have **not** verified this session).
- **Sensei:** approve identity, camera choice (perspective vs ortho), seasons model, and the cultural dressing option.

---

# Appendix — Full Art Direction

## 1. Visual identity

**Statement.** *Isla is a keepsake diorama of a forgotten island, seen at golden hour: soft, toy-like forms in sun-faded colour, wrapped in sea haze. As you restore it, colour returns to the island one region at a time.*

**Mood keywords:** **Sun-warmed** · **Weathered** · **Hushed wonder**

- *Sun-warmed:* warm cream key light, never pure white; cool violet shadows, never black; ACES-like soft roll-off.
- *Weathered:* sun-faded saturation (environment S capped ~0.6), coral-stone and driftwood materials, moss and plant-ruins growing on structures.
- *Hushed wonder:* mist pockets, low sea haze hiding the world edge, fireflies, a few gently glowing mystery objects. Mystery is shown with **light, not darkness**.

**Not generic, because:**
1. **Colour = progress.** Each restoration region has a `bloom` value (0→1) in a per-chunk mask texture. Unrestored areas render at ~40% saturation with +mist and cooler grading, and restoring them "blooms" colour back over ~2.5 s. This is both a game mechanic and the art direction, and the screenshots will show it.
2. **One light, one palette.** Every pack is re-lit by the same material and graded by the same time-of-day table, so a beach shop and a castle wall look like they were lit by the same sun on the same island.
3. **Diorama framing.** Haze and a soft vignette fade the island edge into sea and sky. There is no hard world border, so the island reads as a handheld object, which fits the "keepsake" identity.
4. **Cultural specificity (option for Sensei).** Coral-stone ruins (old Philippine churches use coral stone), capiz-shell window glow at night, parol-style festival lanterns built from noel string-lights, banig-weave patterns on cloth and UI, and crops like kamote, ube, calamansi, pechay, talong and palay. All are reference-inspired, nothing copied.
5. **What we refuse:** default PBR grey shadows, pure-black outlines, saturated primary "resort" colour everywhere, flat untextured terrain under detailed props, and lifeless static scenery.

### Design-council lens (five-designer critique of the raw asset set as-is → target)
| Lens | As-is score | Target | Note |
|---|---|---|---|
| Ive — material truth | 3/5 | 5 | The packs are honest toy-like plastics. Lean in: soft rounded light that respects the rounded forms, no fake realism (no normal maps, no PBR metal). |
| Rams — economy | 2/5 | 4 | 677 models, many off-theme. A curated ~250 plus strict palette roles beats "use everything". |
| Hadid — flow | n/a → 4 | 4 | Regions as "rooms" with their own grading accents (cove = teal mist, orchard = gold, ruins = lavender haze). Thresholds are marked by a light change, not a loading screen. |
| Ingels — delight | 2/5 | 5 | Colour-return restoration; grass parts around the player; window glow at dusk. Each of these also serves a function. |
| Norman — clarity | 2/5 | 4 | Interactables need a consistent, contrast-safe affordance (dual-tone ring). Ripeness and wetness need non-colour cues. |

**Tension named:** Ingels (alive, delightful) vs Rams (restraint, phone budget). **Resolution:** every ambient effect must either carry information (wind direction = weather; smoke = someone's home; glow = interactable or night) or cost ≈0 (shader-only, no extra draw calls).

---

## 2. Core visual set vs excluded / quarantined

Mostly **agree** with ASSETS.md. Where I disagree, I say so below.

| Pack | Verdict | Use | Disagreement / additions to ASSETS.md |
|---|---|---|---|
| **nature** (72) | **CORE** | Trees, pines, grass, flowers, rocks, logs, plant-ruins, bramble | Agree. Its atlas is the **season pivot**: make spring/summer/autumn variants of `nature` atlas (green strips → ochre/orange for autumn). One 25 KB texture swap re-seasons all foliage. |
| **beach-2** (77) | **CORE (curated)** | Palms, docks, boats/rowboat/raft/sailboat, stilt cabins, shops, coral, seaweed, fishing rods/floats, picnic tables, tables | **Stricter than ASSETS.** Quarantine the "resort" set (deck chairs, umbrellas, inflatable rings/buoy packs, surfboards, lifeguard chairs) to a late-game **"island reopens to visitors"** milestone. Their saturated primaries then mark that restoration payoff. They do not belong on a forgotten island early on. |
| **castle-low-poly** (44) | **CORE (re-tinted)** | Houses, windmills, fountain, lanterns, braziers, flags, walls/towers as ruins | **Re-tint the atlas**: blue/red tile roofs → terracotta + weathered sea-green; slate-blue stone → warm coral-stone. As-is they read as medieval RTS. Exclude weapons/siege/targets/spike traps (agree). |
| **golf** (97) | **PARTIAL** | Fences (obstacle-05/07-2/08/10), flowery arch (obstacle-12), plain plateau blocks (e.g. modular-06/22/23/28/53/56/58/60/72/76) as raised beds and rock shelves | **Disagree that golf blocks should be the cliff system.** Most pieces carry mini-golf rails and holes, and their footprints are irregular (2.9×4.3, 6.5×5.2…) and don't snap to the 1 m tile grid. Use them as the **style reference** for procedural terrain (green top, rounded dark lip, warm earth sides) and as occasional set pieces. Quarantine the orange towers/hammers/spinners. |
| **noel** (99) | **CONDITIONAL CORE** | If the design keeps a snowy winter: snowy pines/rocks/logs/bushes, chalets, snow fences, wooden benches, sleds, snowmen, string-lights | Depends on the seasons decision. Either way, **ice caves/pillars → frozen mystery grotto** (a region-only set) and **string-lights → year-round festival/parol dressing**. Exclude christmas balls (except festival), ski/slalom/road barriers, warning signs. Noel atlas is 1024² (largest); downsample to 512² in remaster. |
| **medieval-dungeon** (23) | **REGION-ONLY** | Ruin interiors / caves: columns, door frame, urns, barrels, chests, chains, torches, mural lamp, grid gate | Atlas is dark (mean V 0.40). Two variants: dark original for underground only; a lifted, mossy coral-stone variant for surface ruins. Traps become puzzle mechanisms (agree). |
| **construction** (49) | **CORE (re-tinted, curated)** | Axe, shovel, hammer, saw, wheelbarrow, ladder, bricks, planks/plank-stack, pallets, cement bags → **sacks** (rice/feed) | Re-tint the safety-orange swatch to wood/ochre: one swatch edit recolours every handle. Exclude power tools, container, cinder blocks, cones, hard hat, rebar, LED tower (agree, plus cinder blocks). |
| **street-furniture** (42) | **SELECTIVE** | Picket fences (sharp-fence ×2, great for farms), mailbox, city-plant planter, vintage street light, cast-iron park bench, hedges (city-bush, tinted) | Agree on excluding vehicles/signs/barriers/billboards/bins. Note: bike-rack material is metallic 0.9, which the override drops. |
| **casino** (31) | **QUARANTINE → festival** | Fortune wheel, lottery cage, dice, cards (×8–10 scale) | Agree. |
| **candy-shop** (26) | **ITEMS ONLY** | Treats/gifts as held items and icons | Agree; colour via `IslaMaterial` palette slots instead of the bundled r186 shader (one material system). |
| **fall-guys** (50) | **QUARANTINE → events** | Hot-air balloons (distant horizon dressing at festivals), inflatable flamingo/beach ball (visitors milestone) | Agree. |
| **cardboard** (67) | **EXCLUDE** | none | Agree, and also: **40 distinct 1024² atlases (6.4 MB)** break batching. Amazon-logo robots must never ship. |

**Squint test of the core set (visual-audit Step 1):** loudest elements as-is are the saturated pinks/oranges (coral, autumn trees, beach primaries) and the castle's blue roofs. After remaster, the loudest things should be **the player, interactables, ripe crops, and lit windows at dusk**. Nothing in the environment should out-shout them.

---

## 3. Unification strategy (three.js techniques + phone cost)

### 3.1 Build-time atlas remaster (cost at runtime: 0)
Part of the copy script that ASSETS.md §7 already requires:
1. Strip embedded images from each copied `.glb` and point every file at a shared `public/atlases/<pack>.<season>.webp` (or KTX2/Basis later). **Saves ~18 MB download.**
2. Per-pack HSV normalisation toward Isla's palette: target mean S ≈ 0.45, mean V ≈ 0.68 (measured: beach 0.52/0.76, nature 0.52/0.64, castle 0.41/0.69, dungeon 0.29/0.40, golf 0.46/0.58).
3. Targeted swatch recolours (castle roofs/stone, construction orange, noel downsample).
4. Season variants (nature, ground) and a "lit" emissive-mask variant: an R8 mask marking window/lantern swatches in UV space, so windows glow at night without new geometry.

Textures stay **NearestFilter-free**, so they need `LinearFilter` + mipmaps. The swatch gradients are smooth, so no bleeding issues at 512².

### 3.2 Shared `IslaMaterial` (replaces every pack material on load)
Implemented as `MeshLambertMaterial` + `onBeforeCompile` (keeps three's fog/shadow/instancing chunks; Lambert is cheaper than Standard). One instance per atlas (~10 materials total).

| Feature | Technique | Phone cost |
|---|---|---|
| Soft toon light | Wrapped (half-)Lambert `n·l*0.5+0.5`, then **3 soft bands** via `smoothstep` (lit / mid / shade) with 0.08 softness, *not* hard cel steps (the packs' rounded forms look wrong with hard cel) | ~6 ALU/frag |
| Tinted shadows | Shadow and shade band lerp toward `shadowTint` (day `#4b4f7a` at 35%) instead of darkening to black | ~2 ALU |
| Hemisphere fill | Sky/ground colour by `normal.y` (grading table) | ~3 ALU |
| In-material grading | Uniforms: `lift`, `gain`, `saturation`, `warmth`, applied at the end of the fragment shader. **No post pass.** | ~8 ALU |
| Restoration bloom | `bloomMask` DataTexture (1 texel per 8×8-tile chunk, bilinear) → lerps saturation 0.4→1.0 and mist 0.35→0 | 1 tex fetch |
| Mist / haze | Custom fog: `max(heightFog(y<0.6), edgeFog(dist from island centre))` coloured by grading table. Not three's linear depth fog, which looks wrong at a high camera. | ~6 ALU |
| Cloud shadows | 128² tiling noise texture scrolled by wind, multiplied into the key light (0.85–1.0) | 1 tex fetch |
| Wind sway | Vertex: bend by `(localY/height)^1.6 * swayAmp * sin(t*freq + phase(worldPos))`, with `swayAmp` per model in the manifest (grass 0.08, palm 0.05, tree 0.03, building 0) | ~10 ALU/vert |
| Snow / wet coverage | `snowAmt` uniform: whiten where `worldNormal.y > 0.65` with noise breakup (snows **every** pack's roofs/rocks for free). `wetAmt`: −15% value, −10% sat, plus a tiny spec glint | ~5 ALU |
| Emissive windows | Emissive mask × `nightGlow` uniform × warm `#ffc86b` | 1 tex fetch |
| Occlusion dither | Screen-door Bayer 4×4 `discard` when `fade < threshold` (opaque, depth-correct, no sorting) | ~4 ALU, only on flagged objects |

**Outline: NO global outline.** Post-process edge detection needs depth+normal buffers (too expensive on phones), and inverted-hull on everything doubles vertex work and looks "cartoon", not "keepsake". Outlines are reserved for **function**: an inverted-hull rim on the *currently targeted* interactable only (1–3 extra draw calls). That follows Rams (an outline is a signal, not decoration) and Norman (consistent mapping: outline = "you can act on this").

### 3.3 Palette constraints (primitive tokens → semantic roles)
**60-30-10:** 60% ground/foliage/sea naturals · 30% structures (wood, coral-stone, terracotta, thatch) · 10% accents (flowers, fabrics, lanterns, crops, characters).

| Token | Hex | Role |
|---|---|---|
| `sea.deep` | `#2f6f7a` | open water |
| `sea.shallow` | `#5fc4c0` | shore water |
| `foam` | `#f4f1e4` | foam lines, highlights |
| `sand` / `sand.wet` | `#e8d3a5` / `#c9b07f` | beach |
| `grass` / `grass.light` / `grass.shade` | `#6fa255` / `#9cc26a` / `#4d7d4a` | ground |
| `earth` / `earth.dark` | `#9b6a42` / `#6b4630` | cliff sides, paths |
| `soil.dry` / `soil.wet` | `#7a5236` / `#3f281b` | tilled tiles |
| `wood` / `wood.dark` | `#a8754a` / `#6e4a33` | structures |
| `coralstone` / `stone.shade` | `#d9c4a3` / `#9c8f86` | ruins, walls |
| `terracotta` / `thatch` | `#c8714f` / `#d6b36a` | roofs |
| `accent.hibiscus` / `accent.ube` / `accent.calamansi` / `accent.lantern` | `#e8606b` / `#8a6cc4` / `#b9d65a` / `#ffc86b` | 10% accents |
| `shadow.tint` | `#4b4f7a` | all shadows (day) |
| `mist` | `#e6efe9` | haze (day) |
| `interact.ink` / `interact.cream` | `#3a2a3f` / `#fff4d6` | **reserved**: interaction affordance only |

Rules: environment saturation ≤ 0.6 after grading; accents ≤ 0.8. `interact.*` tokens are **never** used for decoration. No pure `#000` / `#fff` anywhere in the world.

### 3.4 Time-of-day grading table (interpolated per frame on uniforms; tokens, not magic numbers)
| Key | Sun colour / int. | Hemi sky / ground | Shadow tint | Sat | Mist | Sky gradient top → bottom |
|---|---|---|---|---|---|---|
| dawn 06:00 | `#ffd9b8` / 1.6 | `#cfe0f0` / `#8a8f6a` | `#6a5a8a` | 0.85 | `#f1dfe0` heavy | `#9fb8d8` → `#f6cfb8` |
| day 10:00–15:00 | `#fff0cd` / 3.0 | `#f6f2e0` / `#648a64` | `#4b4f7a` | 1.0 | `#e6efe9` light | `#c5e9e2` → `#f4ecd2` |
| golden 17:00 | `#ffc98f` / 2.4 | `#f6dcc0` / `#7a7a50` | `#5a4a7a` | 1.05 | `#f6dcc0` | `#f2c49b` → `#fbe2c0` |
| dusk 19:00 | `#e89a8a` / 0.9 | `#7a7fb8` / `#4a4a5a` | `#3a3a6a` | 0.8 | `#a98fb0` | `#4a4f8a` → `#d89a9a` |
| night 21:00+ | `#9bb7ee` (moon) / 0.55 | `#3a4a7a` / `#2a3040` | `#262a50` | 0.65 | `#3a4570` | `#1f2a55` → `#5a5a8a` |

(Pocket World's day/night colours, `#fff0cd` sun → `#9bb7ee` moon, carry over directly; this keeps continuity with Sensei's earlier look.)
Weather offsets: rain = sat −0.15, gain −0.1, mist +, `wetAmt` 1; overcast = cloud-shadow amplitude 0, shadow strength 0.5.

### 3.5 Season grading
| Season | Atlas swap | Ground | Grading offset | Props |
|---|---|---|---|---|
| Spring | nature.spring (lighter greens, more blossom pinks) | grass.light bias | warmth +0.02 | extra flower instances |
| Summer | nature.summer (base) | base | sat +0.05 | butterflies peak |
| Autumn | nature.autumn (green strips → ochre/orange) | grass → olive-gold | warmth +0.05 | falling-leaf particles |
| Winter (if snow) | nature.winter + noel swap-ins | `snowAmt` 0.85 | sat −0.1, cooler | noel snow set, chimney smoke ×2 |
| (Alt.) Wet season | base | `wetAmt` 0.6 | sat −0.05 | rain, puddle decals |

### 3.6 Shadows
- **One directional shadow map** whose frustum follows the camera target and is **snapped to texel size** (prevents shimmer). Phones: 1024², `PCFShadowMap` (not Soft). Desktop: 2048².
- **Casters:** trees, buildings, characters, large props only (manifest flag). Grass, flowers, small props and crops do not cast.
- **Receivers:** terrain, structures.
- **Blob shadows** (instanced radial-gradient quads, multiply) under characters, animals and crops: always on, so contact grounding survives the Low tier, where the shadow map is off.
- Terrain gets **baked vertex AO** at cliff bases and under tile edges (free at runtime).

### 3.7 Quality tiers (auto-detected from the first 3 s of frame time; user-overridable)
| | Low | Mid (target: mid-range phone) | High |
|---|---|---|---|
| DPR cap | 1.0 | 1.5 | 2.0 |
| MSAA | on | on | on |
| Shadow map | off (blob only) | 1024 PCF | 2048 PCF |
| Wind sway | grass only | all | all |
| Particles cap | 40 | 120 | 300 |
| Real point lights | 0 | 2 nearest | 4 nearest |
| Post | none | none | optional photo-mode tilt-shift + vignette |

---

## 4. Camera

**Recommendation: narrow-FOV perspective. Vertical FOV 20°, pitch 40° below horizontal, yaw fixed at 45°.** Distance scales with zoom.

- **Why not orthographic:** ortho is the classic iso and makes tile picking trivial, but it flattens the "real 3D" Sensei asked for. With a 20° FOV, near objects are only ~6% larger than far ones, so the grid still reads clearly. The slight vertical convergence and depth-scaled haze give the diorama feel, and picking with a raycast is just as easy. **Cost difference: zero.** If Architect prefers ortho for engineering reasons, the art direction survives (use `OrthographicCamera`, same angles), so this is a soft preference, not a non-negotiable.
- **Pitch 40°** (steeper than the true-iso 35.26°) shows more of the ground plane. Tiles read better, and tall trees hide less.
- **Zoom range:** expressed as visible **tile width**, not distance, so phone portrait and desktop feel equivalent.
  - Phone portrait: 9 (close) – 12 (default) – 16 (far) tiles wide.
  - Landscape/desktop: 14 – 20 – 28 tiles wide.
  - Zoom eases with `1 - exp(-dt*8)` damping (Pocket World pattern). Pinch and wheel both supported.
- **Rotation: fixed** (per Sensei's "fixed isometric camera"). 90° snaps are a later option (Phase 5, accessibility/comfort setting) because every asset is real 3D. Not in the MVP: rotation multiplies level-dressing QA by 4 and breaks the player's mental map of the island.
- **Follow:** camera target leads the player by 0.6 tiles in the move direction, critically damped (no overshoot). Dead-zone 0.5 tiles so small adjustments don't move the world.
- **Occlusion handling:**
  1. **Dither fade:** each frame, test occluders (manifest `occluder: true` = trees, buildings, cliffs taller than 1.5 m) against a capsule from the camera to the player and the currently targeted tile. Occluders fade to 35% (screen-door dither, see 3.2) over 200 ms ease-out and return over 300 ms.
  2. **Player x-ray silhouette:** the player is drawn a second time with `depthFunc = GreaterDepth` in `interact.ink` `#2b2545` at 55% alpha, so the player is always findable (≥2.1:1 even on soil; 4–9:1 on most grounds).
  3. **Roofs:** buildings are **entered as separate interior scenes** (cheapest and clearest). Roofs never need to lift, so roof-lift is not needed.

---

## 5. Terrain, water, sand, tilled soil, crops (procedural, matched to the packs)

**Principle:** procedural pieces use the **same `IslaMaterial`** and a small custom **`terrain` gradient atlas in the same swatch format** as the packs. Season swaps, grading and snow then work identically on terrain and props.

**Terrain (heightfield with terraces):**
- Tile grid with integer **height levels (0.5 m steps)**, matching the golf blocks' visual language: flat green top, **rounded 0.08 m dark lip bevel**, warm earth sides with 2–3 horizontal strata bands, baked AO at the base.
- Generated per 16×16 chunk as one merged BufferGeometry (1 draw call per chunk).
- Top-surface colour from a **ground-type DataTexture** (1 texel per tile: grass/path/sand/soil/stone), bilinear-sampled, so borders blend softly. Add ±4% low-frequency value noise so large lawns aren't flat.
- **Grass detail:** nature `grass-0x` models instanced at density 1–3 per grass tile (Mid tier), with wind sway and **player push** (bend away within a 0.8 m radius; a uniform holds the player position).

**Sand:** the same ground shader. `sand` blends to `sand.wet` within 1.2 m of the waterline (from a shore-distance texture), plus sparse shells/pebbles (instanced tiny rocks).

**Water:** one large plane at y=0, extending past the island into haze.
- Colour from a precomputed **shore-distance texture** (CPU, from the tile map), not a depth texture (a depth pre-pass is too expensive on phones): `sea.shallow` → `sea.deep` over 0–4 m.
- **Foam:** stepped band at shoreDist < 0.15–0.3, animated with `sin(t*1.2 + shoreDist*20)` so it breathes in and out.
- **Surface:** tiny vertex swell (±0.03 m) plus a scrolled 64² noise texture producing sparse `foam`-coloured glints. Sky tint comes from the grading table; no planar reflections.
- **Fish shadows / ripple rings** at fishing spots (shader rings): function plus delight.

**Tilled soil (the most important readability tile):**
- A separate instanced tile mesh, raised 0.04 m, with **3 furrow ridges** in geometry (~40 tris) so it reads by **shape**, not colour alone.
- Dry `soil.dry` `#7a5236` (2.26:1 vs grass). Wet `soil.wet` `#3f281b` (**2.02:1 vs dry**, 4.56:1 vs grass) **plus** a sparse sheen-glint pattern, so the wet state also has a texture cue for colour-blind and bright-sunlight phone players.
- Wet fades back to dry overnight (state change, not animation).

**Crops:**
- **Procedural crop kit** in code: stem, leaf (2-tri diamond), bulb/fruit (low-poly icosphere, 1 subdivision), cluster and vine primitives. Each crop is a data recipe (stage → parts, colours from the `crops` swatch atlas sampled to match the nature pack). **≤150 tris per stage**, one InstancedMesh per crop-stage.
- **5 stages:** seed mound → sprout → young → mature → ripe. Each stage changes **silhouette and height** (+30–40% per stage), not only colour.
- **Ripe cue (non-colour, required):** the ripe stage adds a distinct shape (fruit/flower above the leaf line), a 1.5 s idle "ready" bounce (scale 1→1.04→1) every 4 s with a random phase, and a tiny sparkle. Ripe-red vs leaf is **1.02:1** in luminance, so colour alone is not allowed.
- Wind sway inherits from the material (crops `swayAmp` 0.06).

---

## 6. Characters

**Recommendation: procedural "rigid-skinned chibi", built in code.** This extends Pocket World's `makeCharacter()`. CC0 rigged base is the fallback; AI generation is not used for characters.

| Option | Style match | Solo feasibility | Animation | Verdict |
|---|---|---|---|---|
| **A. Procedural rigid-skinned chibi** | High: rounded primitives match the packs' soft toy forms; colours from the same atlas | High: no DCC pipeline; Pocket World already proves the look | Code/JSON rotation keyframes → `AnimationClip` on bones (the packs already use node animations) | **Primary** |
| B. CC0 rigged low-poly base | Medium-high (similar marketplace aesthetic) | Medium: retargeting, scale fixes, palette re-bake; villagers look samey unless modular | Large ready-made clip libraries | **Fallback** if A's animation quality stalls by end of the Phase 2 spike. Scout must verify licences. |
| C. AI 3D (Higgsfield `generate_3d`) | Low: baked photo-ish textures, inconsistent topology, no rig, each character looks different | Low: retopo + rig + palette bake per character is a pipeline trap | None | **Not for characters.** Possible later for unique static hero props (shrine, statue) after a style-match test and palette re-bake. |

**How A works (one draw call per character):** build each body part (head, hair, torso, 2 arms, 2 feet, optional hat/tool socket) as primitives, assign each vertex `skinIndex = partBone`, `skinWeight = 1`, and merge into **one `SkinnedMesh`** with ~8–10 bones. You get rigid-part animation, **one draw call**, one atlas material, and ~800–1,500 tris. Variants (villagers, outfits) are data: part shapes + palette slots. Animals use the same kit.

**Proportions (scale-locked to the packs):** castle houses are ~2.3 m tall with doors roughly 1 m (estimated from contact sheets; verify by measuring the door in Phase 2). Characters are **~1.1 m tall, head ≈ 42% of height**, chunky feet, no fingers, dark oval eyes with a highlight (Pocket World style), no outlines.

**Animation set (MVP → later):**
| Clip | Frames/feel | Phase |
|---|---|---|
| idle (breath bob, blink) | 2.4 s loop | 2 |
| walk / run | 0.5 s / 0.36 s cycle, 2-step bob, arm swing | 2 |
| tool swing (hoe/axe/pick: overhead arc) | 120 ms anticipation, 90 ms strike, 200 ms recover | 3 |
| water (tilt + droplets) | 600 ms | 3 |
| plant / harvest (crouch, pull, item pops overhead) | 450 ms + 300 ms pop | 3 |
| carry overhead, sit, sleep | loops | 3–4 |
| fish cast / wait / reel / catch | 4 clips | 4 |
| emotes: wave, nod, surprised hop, laugh | 400–700 ms | 4 |
Root-level squash and stretch on landings and hops (scale y 0.92 → 1.04 → 1).

---

## 7. The "alive" layer

### Ambient systems (all instanced/shader; phone caps from §3.7)
| System | What it communicates | Technique | Cost |
|---|---|---|---|
| Wind sway (grass/foliage/crops/palms/flags/sails) | Weather and wind direction | Vertex shader in `IslaMaterial` | ~0 extra draws |
| Cloud shadows | Time passing, scale of sky | Scrolled noise in key light | 1 fetch |
| Water foam + glints + swell | Shore, fishing spots | Water shader | 1 draw |
| Butterflies (day, flowers) / fireflies (night, mist zones) | Healthy restored areas, mystery spots | InstancedMesh of 2-quad wings (vertex flap) / additive points | 1–2 draws |
| Seagulls | Coast, open sky | 6–10 V-meshes on looping Bézier paths + distant cries (audio) | 1 draw |
| Chimney smoke | "Someone lives here" (only occupied houses) | 6 instanced puffs per chimney rising, scaling up, fading | 1 draw total |
| Falling leaves (autumn) / petals (spring) | Season | Instanced quads near camera only | 1 draw |
| Night lights | Home, safety, interactables | Emissive-mask windows + additive glow billboards + ground light-pool decals; only 2 real point lights near the player (Mid) | ~3 draws |
| Restoration bloom | Progress | Mask-texture saturation lerp | 1 fetch |
| Grass push | Player presence | Player-position uniform | ~0 |

### Seasons
See §3.5. Each change happens **overnight** (during the sleep transition), never as a visible morph, so there is nothing to animate and nothing to reduce.

### Motion design specification (artisan-motion-design format)

**Motion principles**
| Token | Value | Usage |
|---|---|---|
| `dur.micro` | 100 ms | Hover/target ring appear, button press |
| `dur.short` | 200 ms | Occluder fade-out, item pop start, UI panel |
| `dur.medium` | 300 ms | Occluder fade-in, harvest pop, panel close |
| `dur.long` | 450 ms | Scene/interior cut (fade through `mist`) |
| `dur.bloom` | 2,500 ms | Restoration colour return (a **world event**, exempt from the 500 ms UI cap, non-blocking) |
| `ease.enter` | cubic-bezier(0, 0, 0.2, 1) | appearing |
| `ease.exit` | cubic-bezier(0.4, 0, 1, 1) | leaving |
| `ease.standard` | cubic-bezier(0.4, 0, 0.2, 1) | camera, fades |
| `ease.pop` | cubic-bezier(0.34, 1.56, 0.64, 1) | item/harvest pop only |
| `stagger` | 60 ms, max 5 | crop-row harvest, inventory items |
| `ambient.period` | 2–6 s, randomised phase | sway, bob, foam (never in sync) |

**Animation specs**
- **Interaction target ring.** Trigger: player faces an interactable tile/object. Property: ring scale 0.85 → 1, opacity 0 → 1. Duration `dur.micro`, `ease.enter`. **Dual-tone** (`interact.ink` outer 3 px + `interact.cream` inner 2 px), so one tone always clears 3:1 (measured min: grass 4.41, sand 9.03, soil 6.21, roof 3.75, sea 6.41, night grass 8.77). Reduced motion: appears instantly.
- **Targeted-object rim.** Inverted hull in `interact.cream`, opacity 0 → 1, `dur.micro`. Reduced motion: same (no movement involved).
- **Tool impact.** Tile: squash y 1 → 0.9 → 1 over 160 ms plus 4 dust particles. Optional camera nudge 0.04 tiles, 120 ms. Reduced motion: no camera nudge; particles become a single 150 ms puff.
- **Harvest pop.** Item rises 0.6 m and scales 0.6 → 1, `dur.medium` `ease.pop`, then flies to the HUD slot in 300 ms `ease.exit`. Reduced motion: item fades in above the head for 300 ms, then the inventory count ticks.
- **Occluder fade.** Dither threshold 1 → 0.35 over `dur.short` `ease.enter`; back over `dur.medium` `ease.exit`. Reduced motion: same (a functional fade that communicates where the player is).
- **Restoration bloom.** Region mask value 0 → 1 over `dur.bloom` `ease.standard`, radiating from the restored object (mask stepped by chunk distance, 60 ms stagger per ring, max 5 rings). Reduced motion: 450 ms crossfade of the whole region.
- **Ripe ready bounce.** Scale 1 → 1.04 → 1, 1.5 s, every 4 s ± random. Reduced motion: no bounce; a static sparkle icon is shown instead (the cue is kept, the motion is removed).

**Choreography: entering an interior**
1. Player walks into the door trigger at 0 ms.
2. Screen fades to `mist` colour, 0–200 ms `ease.exit`.
3. Scene swaps at 200 ms (hidden).
4. Interior fades in, 200–450 ms `ease.enter`; the player is already standing inside the door.

**Reduced-motion summary** (`prefers-reduced-motion` or the in-game "Calm motion" toggle, which defaults to the OS setting)
| Animation | Full motion | Reduced motion |
|---|---|---|
| Wind sway | 100% amplitude | 30% amplitude, slower period |
| Camera follow | Damped lead | Damped, no lead, no nudge/shake |
| Birds / butterflies / leaves | On | Butterflies/birds static or off; leaves off |
| Foam / water swell | On | Foam static band; swell off |
| Restoration bloom | 2.5 s radiating | 450 ms crossfade |
| Ripe bounce | Bounce | Static sparkle icon (kept) |
| Occluder fade | Fade | Fade (kept: functional) |
| Interaction ring | Scale-in | Instant (kept) |
| Day/night | Continuous | Continuous (very slow, not motion-sensitive) |

**Performance considerations:** every ambient effect is either a vertex/fragment-shader term in the shared material or one InstancedMesh, and nothing animates via per-object CPU matrix updates except characters (bones) and pops. Budget on the Mid tier: ambient layer ≤ 10 draw calls and ≤ 1.5 ms GPU.

---

## Visual Audit Report (artisan-visual-audit format) — raw asset set vs Isla target

### Overall assessment
**Score:** 5/10 as-is → projected 8/10 after the remaster + shared material.
**Summary:** The packs share a strong technical base (one gradient atlas per pack, rounded toy-like low-poly), but their saturation, value and era vary widely, and the default PBR material gives them no shared light. Gameplay-critical readability (interactables, ripeness, wetness) is currently undefined and fails contrast in key cases.

### Squint test results
- **Primary focus (as-is):** saturated accents (pink coral, orange autumn trees, primary resort items, blue castle roofs). This is wrong: they compete with the player.
- **Reading order:** unclear across mixed packs.
- **Visual noise:** high when packs are mixed un-curated; low within a single pack.

### Findings
#### [CRITICAL] Color — interaction highlight fails on light grounds
**Current:** undefined; a typical cream highlight `#fff1c2` measures 1.30:1 on sand and 2.67:1 on grass.
**Issue:** WCAG non-text UI contrast needs 3:1; players can't see what they're targeting on the beach.
**Fix:** dual-tone ring `#3a2a3f` outer + `#fff4d6` inner (min 3.75:1 across all eight ground types tested).

#### [CRITICAL] Color — ripeness is colour-only
**Current:** red fruit `#e8606b` on leaf `#5f9a4c` = 1.02:1 luminance.
**Issue:** invisible to deuteranopes and in bright sunlight on phones.
**Fix:** ripe stage changes silhouette (fruit above leaf line), plus a bounce or a static sparkle (reduced motion).

#### [CRITICAL] Color — wet vs dry soil indistinguishable
**Current:** a typical pairing measures 1.56:1.
**Fix:** `soil.wet #3f281b` (2.02:1 vs dry) plus a sheen-glint pattern; furrow geometry for dry vs untilled.

#### [CRITICAL] Consistency — no shared light, per-pack saturation drift
**Fix:** build-time atlas normalisation (target S 0.45 / V 0.68) + `IslaMaterial` + grading table (§3).

#### [IMPROVEMENT] Consistency — off-theme hues in core packs
**Suggestion:** castle roof/stone re-tint; construction orange → wood; resort beach items quarantined to the "visitors" milestone.

#### [IMPROVEMENT] Performance — 18.3 MB of duplicated embedded atlases
**Suggestion:** strip on copy; ~10 shared atlases, WebP or KTX2.

#### [IMPROVEMENT] Hierarchy — environment too loud
**Suggestion:** environment S ≤ 0.6; the brightest values and highest saturation are reserved for player, interactables, ripe crops and night windows.

### Contrast report (measured)
| Element | Foreground | Background | Ratio | Pass (3:1 UI / 4.5:1 text) |
|---|---|---|---|---|
| Cream highlight on sand | `#fff1c2` | `#e8d3a5` | 1.30:1 | NO |
| Cream highlight on grass | `#fff1c2` | `#6fa255` | 2.67:1 | NO |
| Dual ring (ink) on grass | `#3a2a3f` | `#6fa255` | 4.41:1 | Yes |
| Dual ring (ink) on sand | `#3a2a3f` | `#e8d3a5` | 9.03:1 | Yes |
| Dual ring (cream) on soil | `#fff4d6` | `#7a5236` | 6.21:1 | Yes |
| Dual ring (cream) on night grass | `#fff4d6` | `#2f4a45` | 8.77:1 | Yes |
| Player x-ray silhouette on grass | `#2b2545` | `#6fa255` | 4.80:1 | Yes |
| Player x-ray silhouette on roof | `#2b2545` | `#c8714f` | 4.08:1 | Yes |
| Ripe red vs leaf | `#e8606b` | `#5f9a4c` | 1.02:1 | NO → shape cue required |
| Wet soil vs dry (proposed) | `#3f281b` | `#7a5236` | 2.02:1 | Partial → plus sheen cue |
| UI ink on cream panel | `#3d4a3a` | `#fbf6e6` | 8.68:1 | Yes |
| UI muted on cream | `#6b7563` | `#fbf6e6` | 4.47:1 | Borderline → darken to `#647060` |
| Pocket World tip text | `#6b8068` | `#fffff4` | 4.25:1 | NO (for text) → darken if reused |
| Night UI ink on dusk glass | `#f4ecd8` | `#2e3858` | 9.79:1 | Yes |

### Quick wins (effort → impact)
1. **Strip embedded atlases on copy:** ~1 hour of script, −18 MB download, enables season swaps.
2. **Shared `IslaMaterial` with tinted shadows + grading uniforms:** ~1 day, unifies every pack at once.
3. **Dual-tone interaction ring + player x-ray silhouette:** ~half a day, fixes the top two readability failures.
4. **Castle and construction atlas re-tints:** ~2 hours, removes the medieval-RTS and hardware-store tones.

---

## Implementation notes for Phase 2 spike (proposed acceptance evidence)
- One test scene: 1 chunk of terrain + sea, 1 castle house (re-tinted), 20 nature props, 1 beach dock, the chibi player walking, day→night loop, dither-fade working.
- Evidence: screenshots at dawn/day/golden/night and a frame-time capture on one real mid-range Android at Mid tier (target ≤ 16.6 ms GPU at DPR 1.5; accept ≥ 30 fps as the floor).
- No production code until Sensei approves this direction (CLAUDE.md).
