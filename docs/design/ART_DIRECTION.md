# ART_DIRECTION.md — When Everything Blooms (codename Isla)

Owner: Artisan. Status: v2, follows Sensei's final direction (`docs/brief/03-final-creative-direction.md` §4, §12–14) and rulings-v2 (V-02, V-03, V-07–V-10). Region IDs follow V-07; the World Designer owns names, layout and lore in `docs/design/WORLD.md`. Crop stage counts belong to GAME_DESIGN.md. Engine: **three.js 0.187.0** (ARCHITECTURE ADR-001; fallback 0.186.0 only if `IslaMaterial` fails there in S1).

## 1. Identity
**Statement.** A handcrafted miniature world, seen as a perspective diorama on a table: a storybook island where each held region is one moment that someone kept, like a flower pressed in a book. Only the hub's light moves. Restoring a landmark lets a kept moment go, and the year grows back.

**Mood keywords:** *keepsake* (small, held, precious) · *hushed wonder* (mist, light, a few things that glow) · *warm hands* (soft rounded forms, never sharp or clinical) · *bittersweet* (beautiful, but a little too still).

**Signature visual idea: held light.** Every held region is frozen at its own hour of light as well as its season. Its sun does not move, its shadows never change, its particles hang in the air (snowflakes, petals or leaves suspended mid-fall), and its wind runs at 15%. The hub is the only place with a moving sun and full wind. Releasing a season is **the Exhale** (§3.3): suspended particles fall, the light starts to move and colour rolls outward from the landmark. This turns Sensei's narrative seed into something you see from the first minute, and it is cheap: a held region's light is a constant, so its static shadow map renders once (§3.4).

**What keeps it from looking like a generic low-poly asset-store scene:**
| Lever | Rule |
|---|---|
| Shape language | Soft and rounded. Pipeline bevel/normal smoothing on large flat faces; terrain edges get a rounded 0.08 m lip; cliffs show 2–3 strata bands per 1 m step. No knife-edged rock and no raw cube silhouettes at the default zoom. |
| Palette discipline | Each region owns **one hue family** plus shared neutrals (60% ground/foliage/sea, 30% structures, 10% accents). Environment saturation ≤0.6, accents ≤0.8. **One colour means magic** (`glow.wonder`, §9): memory objects, landmarks, jars and Moonbeans share it, so players learn it. No `#000` or `#fff` in the world. |
| Light | Tinted shadows (never grey or black), sky-matched height fog, rim light and aerial perspective on every material. Each region has a different hour, so no two regions share a light. |
| Scale cues | Oversized flowers and grass tufts (1.2–1.4×) next to small doors (~1.4 m) and a 1.1 m chibi. The island sits on a visible **diorama base**: outer cliffs show strata down to a foam ring, and the sea fades into the horizon haze. |
| Material | A subtle paper/felt grain (±3% value) from the cloud-noise texture already sampled for cloud shadows, so it needs no extra fetch. Pack atlases are remastered, never shown as-shipped (§8). |

## 2. Regional visual identities
Each block gives the **held moment** (proposal; the World Designer may change it to fit the lore), the palette (token names, hex targets ±5%), light/sky/fog, key pack models, ambient motion (≤1 particle emitter per region) and the look once **released** (cycling). Observatory and sanctuary are not natural seasons; their held state is the World Designer's call. The visuals below work for any held state.

**hub** (farm + settlement; cycling, starting with the Lean Spring only, V-02)
- Palette: `grass #7fae5c`, `path #cdb68a`, `thatch #d8b36a`, `roof.moss #5f8a86`, `limestone #cdbfa8`, accent `lantern #ffc86b`.
- Light: follows the clock grade (§4.2). Full wind. Cloud shadows. Chimney smoke where someone lives.
- Packs: castle houses and windmills (re-roofed moss/thatch), nature trees/grass/flowers, street-furniture picket fences, benches and planters, golf wooden fences and flowery arch, construction tools and scaffolds.
- Motion: butterflies by day, fireflies at night (shared particle pool). Its seasons follow the calendar as they are released: the tint changes overnight, never as a morph, except during the Exhale.

**spring** (held: the hour before the first rain, WORLD §4)
- Palette: `hay.gold #d9b86a`, `celadon #a8cfb4`, `overcast.lilac #b9a9d6`, `mist.lilac #d9cfe6`, `leaf.young #b5d86a` (buds closed). Shadow tint `#6b6390`.
- Light: heavy violet overcast, no direct key, flat soft shadows, everything leaning toward the cloud. Sky `#8f86b0 → #cfc3dc`. Thick lilac height fog pooled in hollows (y < 1.2 m).
- Packs: nature flowers 01–04, grass, pack-plant, tree-04/06 with a blossom-canopy atlas variant, plant-ruins, bramble, golf flowery arch.
- Motion: seed fluff hanging mid-air, mist breathing. Released: the first rain falls, buds open, blossom.
- Released: the blossom cover drops into ground petals over a few days, then follows the calendar.

**summer-coast** (held: 19:40 on lantern eve, WORLD §4)
- Palette: `sand #ecd9ad`, `sea.shallow #6fd0c4`, `sea.deep #2f7884`, `whitewash #f1e9da`, `roof.sun #d4875e`, `sail #7fbfb4`. Shadow tint `#5b6a8a` (light).
- Light: low sunset key from the west, long warm shadows, coral horizon haze band, strings of unlit lanterns. Sky `#f4a679 → #f6d9a8`.
- Packs: beach-2 docks, boats, stilt cabins (recoloured whitewash), the 2 shops (awnings recoloured), seaweed, coral (desaturated), fishing gear. Palms are capped at about 6 per screen so it never reads as a resort.
- Motion: foam, glints and swell in the water shader. Sails flutter in the vertex shader. Gulls are a shader-only ambient creature. Held tell: waves move but the foam line never advances.
- Released: the sea darkens and storms arrive in autumn (wet cover, cloud-shadow 0); winter brings a pale grey-teal sea.

**autumn** (held: the last golden hour, ~17:30, the sun about to set)
- Palette: `canopy.amber #e08a3c`, `rust #c4553a`, `ochre #d9a74a`, `bark #6e4a33`, `litter #b86b3a`, `shade.plum #5a3f5e`.
- Light: low key from the west, long shadows. Sky `#f3b27a → #fbe0b8`. Warm amber fog banded between trunks (0.5–2 m). 3–5 god-ray cards. **Leaf dapple** is cloud noise at a tighter scale in place of canopy shadow casters, which saves ~8 shadow draws.
- Packs: nature tree-07/08/09, pack-tree-04, pine-14, bare tree-10…13, logs, wood piles, tree-trunk, brown rocks 05/06.
- Motion: leaves hanging mid-fall, canopy sway at 15%.
- Released: the leaves finish falling. Bare trees swap in for winter (an instance swap overnight), then buds.

**winter** (held: snow that never finishes falling, ~16:30 blue hour; chalets dark, WORLD §4)
- Palette: `snow #eef1f4`, `snow.shade #b9c6dc`, `ice #a9d4dc` (noel's cyan desaturated), `chalet #7a5340`, `window #ffc278`, `dusk.blue #4d5f8f`.
- Light: cool key; chalet windows dark, one lamplight amber (emissive mask). Sky `#3f4f86 → #c9b7cf`. Dense blue-lavender fog hides the village's far half.
- Packs: noel snowy pines, rocks, log piles, snow fences, snowbush, chalets 01–06, ice pillars and arches, sleds, string lights as lanterns, streetlight as lamp post. Snowmen are kept as story remnants.
- Motion: snowflakes hanging still. **No chimney smoke**, because nobody lives there (smoke returns after restoration).
- Released: the thaw (§3.3), meltwater wet cover, then spring.

**observatory** (held: the night that stopped, ~23:00, the moon fixed)
- Palette: `night #1f2a55`, `starglass #b9c8ff` (noel ice pillars recoloured), `verdigris #5f9c8c`, `brass #c9a25a`, `stone.night #6a6f8e`, `starlight #f2eedd`.
- Light: cool moon key `#9bb7ee`, starglass emissive, glow cards. Thin cool fog. The sky dome adds a procedural star field and a moon disc in the sky shader (0 draws).
- Packs: castle towers 02/04/06 (verdigris roofs), castle walls as ruins; dungeon columns, door-frame, urns, mural-lamp; noel ice pillars as starglass.
- Motion: stars twinkle (sky shader), slow orbiting motes. Shadows come from towers only.
- Released: day arrives, and at night the stars move.

**sanctuary** (held: the Keeping, a candle-amber interior, WORLD §4)
- Palette: `honey.glass #e3b86a`, `candle #f2c26b`, `teal.deep #274c4f`, `stone.pale #d8d2c2`, `mote.gold #ffe3a0`.
- Light: enclosed candle glow, no sky. **No shadow map** (baked AO plus blobs), which spends the freed budget on glow. Warm amber haze.
- Packs: noel ice-cave and ice-arch re-tinted to amber glass; dungeon columns, door-frame, mural-lamp, urns; procedural jars as one InstancedMesh.
- Motion: rising motes, thousands of tiny jar glows breathing.
- Released: no season; it wakes Gloam (WORLD). It must still fit the sanctuary budget.

**Held edge seen from the hub (0.3 Must, V-04).** The World Designer picks which edge (e.g. a winter hedge or an autumn treeline). The recipe is cheap and identical for every region:
1. **Prop set:** 8–15 instanced props from that region's pack and atlas variant, in a 3–5-tile band at the hub boundary (prop bucket).
2. **Tint:** the region map's border blend and a 4-tile painted ground-tint ramp carry the change across the boundary, and `IslaMaterial` blends to that region's grade, shadow tint and cover (e.g. snow) inside it (0 draws).
3. **Fog band:** fog colour and density switch to the region's values inside the region, plus one soft vertical **fog-curtain card** in the region's fog colour (shared card mesh, 0 extra draws).
4. **Held tell:** a handful of suspended particles in the band (shared pool). This shows the player something is wrong without a word of text.

**Held pocket (O1, 0.3).** Inside Stillwick's rime-line (3–4 tiles) the `held` uniform stays 1: wind 15%, **snowflakes hang at head height** (a fixed 0.9–1.4 m band, ~40 pool particles, 0.02 m/s drift, so the player walks through them), key −20% and saturation −10% (muffled light), lens haze +4%; footsteps muffled (audio), clock pill "—:—". **Boundary:** a 1-tile frost line (`cover` path) plus the held fog-curtain card; flakes appear only past the line and the grade crosses over one tile. Exit is the same line. Cost: 0 draws, ~40 of 120 pool particles, no new ALU.
**Footprints (O2).** One footprint-pair mesh as a single InstancedMesh decal (≤48 instances, ground-aligned, depth write off, 0.45 m stride, props bucket). Opacity is a pure function of the clock: 0→0.9 over 06:00–06:20, linear fade to 0 by 12:00. Tint: ground shadow −25%, a faint pale rim; never `glow.wonder`, because it is evidence, not magic. **Telltale vane (O3):** 1.6 m pole, one large asymmetric arrow head (0.9 m, `brass`/`wood.dark`) against a ring counterweight, so it is the only big asymmetric shape on the hub. It must read as an arrow in a 1-bit silhouette at zoom 16 (≥18 px long). It turns with a 1.2 s `ease.standard` spring; reduced motion snaps.

## 3. Season rendering system (V-02, V-03)
**3.1 Region map and fx texture (ARCHITECTURE §10, §12 own the contract; wording matched).** An R8 **region-map DataTexture** (one texel per tile, sampled by world XZ for terrain and instanced props alike, so no per-instance attribute) indexes the `uSeason[8]` table (grading, foliage hue shift, snow/leaf amount, fog tint) in `IslaMaterial`; the border blend is a one-tile smoothstep. A separate R8 **fx DataTexture** (same dimensions) holds the jar tag bits, tinted via `uFxTable[type]`. The restoration bloom is Artisan's 8×8-tile mask that render only animates (ARCHITECTURE §6). Size: 1 byte per texel (48×36 hub = 1.7 KB per texture; 80×64 = 5.1 KB); earlier "6.9 KB" was wrong. Dirty-rect uploads are an Artisan implementation note, not contract. In 0.3 seasonal looks are grading, not extra atlases.

**3.2 Per-region season uniforms.** `uSeason[8]` (one row per region id, indexed by the region map; one-tile smoothstep border blend), as plain numbers in `data/seasons.ts`. Each row has `grade` (key colour, shadow tint, saturation, lift/gain), `fog` (colour, density, height), `foliageTint`, `cover` (colour, amount, noise scale), `wetAmt` and `held` (0..1: wind scale and particle speed).
- **Cover** is one code path for snow, leaf litter, blossom petals and dawn frost. It applies where `worldNormal.y > 0.65`, thresholded by world-space noise, and lingers where baked AO is darker (snow stays in shade). About 6 ALU.
- **Wet:** value −15%, saturation −10%, and a sparse glint. About 4 ALU.
- **Foliage tint:** vertices with `_SWAY > 0` take `foliageTint`, with a per-instance hue jitter (±6°) so autumn has variety.
- Model swaps (bare winter trees) happen only overnight or during the Exhale, never as a mid-day pop.

**3.3 The Exhale (season release, post-0.3; the 0.3 Repair transformation uses the same code).**
| t | Event |
|---|---|
| 0 ms | The landmark's rim and `glow.wonder` emissive pulse (300 ms, `ease.pop`). Camera eases out 4% and holds; no shake. |
| 200 ms | Suspended particles release: `held` ramps 1→0 over 800 ms, so they fall or drift, and wind returns to 100%. |
| 300 ms–3.8 s | A wave starts from the landmark at ~6 tiles/s (`uWave`: origin, radius, width 3 tiles). Behind the front, the grade lerps from the held key to the hub clock key and the cover recedes through its noise threshold (snow shrinks into shaded patches; it does not fade uniformly). |
| 1.5–4 s | The sky gradient crossfades and the light direction eases to the clock hour over 2.5 s. |
| 4 s | Done. The new state is saved as sim state; the renderer only animates. Then the Remember card. |
Reduced motion: a 600 ms crossfade of grade and cover, with particles removed. Cost: 2 uniforms and about 8 ALU while the wave is active (a `#define` compiled into the main permutation, gated by a uniform).

**3.4 Jars (V-03).** An effect is a per-tile write of tag bits to the fx texture (3×3 to 5×5 tiles) plus a `uFxTable[type]` row (tint, wet or cover, glow). Per ARCHITECTURE §12 at most **one pooled emitter** exists (1 draw, ambient bucket); the newest effect gets it and the rest are tint-only, fading over ~1 s at day end. No full-screen effect. One jar type in 0.3 (Should, behind the S1/G1 gate). Each later jar type adds a param row and never a new program.
**Tint-only jar (D7 fallback, ~3 h, no emitter).** Frost: the `cover` path at amount 0.6 with a noise-ragged 1-tile edge, value −8%, shift toward `snow.shade`, plus a shader glint (~4 ALU, the wet-glint code). Rain: the wet look. Colour is never the only cue: the ragged edge, the glint and cover texture mark the patch. The jar item keeps its `glow.wonder` core, so only the effect gets cheaper.
**3.6 Season ceiling (D5).** A season on a released region = its `uSeason` row (tint, cover, fog) + **3–5 prop swaps** from already-shipped atlas variants (e.g. blossom canopy, bare trees, leaf-litter piles, snow caps, lantern strings), swapped as instance model-ids overnight or in the Exhale; same InstancedMesh buckets, 0 draws, never re-authored sets. **Anchored fallback:** tint only, zero swaps.

**3.7 Postcard frame and the hold ring (O5, O6).** *Keep a moment:* HUD hidden, a 100 ms cream flash (none under reduced motion), then the PNG is composed on a 2D canvas: `postcard.paper #f3e8cf` border 4% of the short side, bottom caption strip 12%, 2% corner radius, 1 px keyline `interact.ink` at 60%. Caption in `font.title`/`font.body`: **"When Everything Blooms"** left (3.2% of short side), "a Brimble story" below (2.2%, small caps), "Day 14 · Lean Spring" right (2.4%, tabular figures). Ink `#3a2a3f` on paper is ~11:1. The shelf copy is a 256 px downsample tilted 1.5°. *Hold to let go:* one `HoldRing` for jars, unkeep and the finale: 56 px (finale 80 px), `interact.ink` 6 px outer under `interact.cream` 4 px sweep, starting after a 120 ms dead-zone so taps never flash it, filling clockwise from 12 o'clock over 800 ms **linear** (literal progress), draining in 150 ms on early release, one `ease.pop` 200 ms on completion. Reduced motion: four stepped quarter fills (200 ms each), no pop. A tap-to-confirm alternative must exist (Advocate).

**3.5 Draw-call budget per region** (Mid tier, default zoom, ~6 chunks visible; target ≤80, hard cap 150, V-10; ≤150k triangles)
| Region | Terrain | Props | Grass + crops | Water + sky | Actors + silhouette | Ambient (≤6) | Ring + rim | Shadow pass | Total |
|---|---|---|---|---|---|---|---|---|---|
| hub | 6 | 18 | 10 | 2 | 8 | 4 | 3 | 20 | **71** |
| spring | 6 | 16 | 12 | 2 | 6 | 4 | 3 | 0–18* | **49–67** |
| summer-coast | 5 | 18 | 6 | 2 | 6 | 4 | 3 | 0–18* | **44–62** |
| autumn | 6 | 20 | 8 | 1 | 6 | 4 | 3 | 0–14* | **48–62** |
| winter | 6 | 18 | 4 | 2 | 6 | 4 | 3 | 0–18* | **43–61** |
| observatory | 6 | 16 | 4 | 2 | 6 | 4 | 3 | 0–8* | **41–49** |
| sanctuary | 6 | 16 | 10 | 2 | 6 | 5 | 3 | 0 | **48** |
\* Held light means the static shadow map renders once on entry; it is 0 on normal frames (`shadowMap.autoUpdate = false`). Actors then use soft blob and contact shadows (in the props bucket). The hub's moving sun re-renders its map at ≤4 Hz; S1 measures this against per-frame rendering. **Ambient = particle pool (1) + card mesh (1: glow halos, light pools, god-rays, fog curtains, premultiplied alpha so additive and alpha share a draw) + shader-only ambient creatures (1) + chimney smoke (1).** Any new effect must name the bucket it draws from. Grass density drops before draw calls rise.

**Phone cost notes.** `IslaMaterial` adds ~3 texture fetches and ~70 ALU per fragment at Mid, against ~45 for stock `MeshStandardMaterial`. That is acceptable only because there is no post-processing, DPR is capped at 1.5 and overdraw is low. Low tier compiles out lamps, rim, grain and the wave via `#define`s. Programs stay ≤4 (Isla, water, sky, silhouette/rim). Permutations are ≤8, pre-compiled with `compileAsync` behind the loading screen (first-frame hitch ≤50 ms).

## 4. Atmospheric lighting on phones without post-processing (V-08)
**4.1 Techniques**
| Technique | How | Cost |
|---|---|---|
| Sky gradient | Dome with 3 stops plus a sun/moon glow; **horizon colour = fog colour**, so the island edge dissolves | 1 draw (sky) |
| Height fog + aerial perspective | Custom (not three.js fog): `max(heightFog(y), distFog(dist to camera target))`. Far fragments also lose saturation toward the sky colour, which creates the layering | ~8 ALU |
| Soft toon light | Wrapped Lambert (`n·l·0.5+0.5`), 3 soft bands (smoothstep, softness 0.08) | ~6 ALU |
| Tinted shadows | Shade band and shadow lerp to the region's `shadowTint` (35%); hemisphere fill by `normal.y` | ~5 ALU |
| Rim | `pow(1−n·v, 3) × key colour × backlight`, on actors and foliage only (define) | ~4 ALU |
| Fake AO | Vertex AO baked by the pipeline (hemisphere samples per vertex, offline), cliff-base cavity in the terrain mesher, contact blobs under props | 0 runtime |
| Night lights | Emissive mask × `nightGlow`, plus `uLamps[4]` (position, radius, colour) computed inside `IslaMaterial` (no three.js point lights, so no permutation churn), plus halo and ground light-pool cards | ~16 ALU at Mid (2 lamps on Low) |
| God-rays | 2–5 tall additive cards per region, faded by view angle and depth (shared card mesh) | 0 extra draws |
| Cloud shadows / dapple | 128² tiling noise scrolled by wind, multiplied into the key light (0.85–1.0); tighter scale for leaf dapple | 1 fetch (shared with grain) |
| Lens haze (phone stand-in for tilt-shift) | Contrast −12% and haze +8% in the top and bottom 18% of the screen (`gl_FragCoord.y`), which reads as a shallow-focus miniature | ~3 ALU |
| Vignette | CSS radial gradient on a DOM overlay | 0 GPU |

**4.2 Hub clock grade** (`data/lighting.ts`; held regions use their fixed key from §2)
| Key | Sun colour / intensity | Shadow tint | Saturation | Fog | Sky top → bottom |
|---|---|---|---|---|---|
| dawn 06:00 | `#ffd9b8` / 1.6 | `#6a5a8a` | 0.85 | `#f1dfe0` heavy | `#9fb8d8 → #f6cfb8` |
| day 10:00–15:00 | `#fff0cd` / 3.0 | `#4b4f7a` | 1.0 | `#e6efe9` light | `#c5e9e2 → #f4ecd2` |
| golden 17:00 | `#ffc98f` / 2.4 | `#5a4a7a` | 1.05 | `#f6dcc0` | `#f2c49b → #fbe2c0` |
| dusk 19:00 | `#e89a8a` / 0.9 | `#3a3a6a` | 0.8 | `#a98fb0` | `#4a4f8a → #d89a9a` |
| night 21:00+ | `#9bb7ee` / 0.55 | `#262a50` | 0.65 | `#3a4570` | `#1f2a55 → #5a5a8a` |

**4.3 Optional desktop-High-only post** (V-08: never required for the look; all review screenshots are taken without it). It is a lazy-loaded chunk (three.js addons `EffectComposer`), never fetched on phones.
- **Tilt-shift DOF:** half-resolution, 2-pass separable 9-tap blur, mixed in by `|depth − focusDepth|` with focus on the player. Clear band ±25% of screen height; maximum blur 3 px at 1080p.
- **Soft bloom:** luminance threshold 0.85 (emissives and `glow.wonder` only), 4 mips, strength 0.35, radius 0.4.
- Gate: both together ≤2 ms on a desktop integrated GPU. They switch off automatically if the tier drops.

**4.4 Quality tiers.** Auto-detected over the **first 5 s**, overridable by the user. They **auto-drop one tier on sustained low FPS** (D-022: rolling 5 s p95 over the tier's budget, at most once per 30 s; no prompt, no toast; never auto-raise mid-session). Budgets per V-10: desktop p95 ≤16.7 ms, mid phone ≤33 ms, low Android ≤40 ms.
| | Low | Mid (phone target) | High |
|---|---|---|---|
| DPR cap | 1.0 | 1.5 | 1.5 on phones; 2.0 on desktop |
| Shadows | blobs only | 1024 PCF | 2048 PCF |
| Wind / grass | grass only / half | all / full | all / full |
| Particle pool | 40 | 120 | 300 |
| Lamps | 2 | 4 | 4 |
| Actors visible | 6 | 8 | 8 |
| Post | no | no | desktop only, optional |

## 5. Camera (V-08: perspective diorama decided; S1 measures it; orthographic is an emergency fallback only)
- One `IsoCameraRig`. **Vertical FOV 22°** in landscape and on desktop. In portrait, FOV is solved on the horizontal axis (ARCHITECTURE), with the vertical FOV capped at 26°; the camera moves back instead. **Pitch 40°** default; S1 compares 35/40° (ARCHITECTURE) and screenshots FOV 20/25/30° for Sensei. **Fixed yaw 45°** (90° snap rotation is a later accessibility option).
- **Zoom** = visible tile width on the short axis, in 3 steps: phone 9/12/16, desktop 14/20/28. Eased with `1−exp(−dt·8)`; pinch and wheel both work. Near/far are derived per step and per the area's height range, to protect depth on 1 m cliffs and the 0.04 m soil lift.
- **Framing:** the player sits 55% down the screen, so the tiles being worked are in the larger, nearer half. Follow lead 0.6 tiles, critically damped, dead-zone 0.5 tiles.
- **Why this sells "diorama":** verticals splay slightly and things shrink with distance, as with a lens over a model. Following the player creates parallax between near props, mid ground and the fogged far layer, which orthographic cannot do. With the lens haze, held-region fog and the visible island base, it reads as a table-top world. A narrow FOV (22°, not 50°) keeps it from feeling like a third-person game.
- **Occlusion:** per-instance dither-fade of occluders (fixed stencil of ~20 tile offsets in `occ`, no raycasts; fade to 35% over 200 ms, back over 300 ms; shadows stay solid), plus the player silhouette (`actor.xray`, 55%, `GreaterDepth`, +1 draw). **D-021: the target ring and tile cursor always draw on top (depth test off) in every occlusion mode.**
- **Tap-accuracy concern:** in perspective, tiles near the top edge look smaller than at the centre: projected tile height scales by about `sin²(pitch−fov/2)/sin²(pitch)`, which is ~0.55× at 40°/22°. Mitigations: the player framing above, a touch-assist radius scaled by the local projected tile size, and the same ray-vs-height-plane picking for any projection (ARCHITECTURE).
- - **D4 FOV set (default 22°).** Same scene, pitch 40°, zoom step 12, camera distance re-solved so visible width is equal; no post. Three sheets at 20/25/30° (plus the 22° default), each with hub farm + player, a terrace edge in the top quarter with a tile-grid overlay, and the held edge. Top-row projected tile height vs centre (formula above): 20° 0.61, 22° 0.57, 25° 0.52, 30° 0.43. Sensei judges: (1) does it read as a diorama (verticals splay, fogged far layer, island base visible); (2) is the top-quarter tile still tappable (printed ratio plus the 200-tap mis-pick count per FOV); (3) does the 1.1 m player look stretched at the edges. Rule: pick the widest FOV that keeps 0 mis-picks.
**S1 must prove** (ARCHITECTURE gates win, review item 7):
  - 200 scripted taps on terrace edges, including the top quarter of the screen: 0 mis-picks.
  - Dither ≤0.5 ms GPU on the mid phone, occlusion CPU ≤0.2 ms, and draw calls unchanged while fading. If dither misses, silhouette only, with the ring still on top.
  - 10-minute soak on iPhone Safari with no reload or context loss.
  - No shadow shimmer while walking, no z-fighting on soil, and p95 frame time per V-10.
  - Labelled screenshots at the 3 pitches for Sensei. Orthographic is built only if perspective fails a gate.

## 6. Characters and creatures (V-05, R-07)
- **Kit:** a procedural rigid-part chibi built in code. One SkinnedMesh with every vertex weighted 1 to its part bone; 8–10 bones (≤16 including tool sockets); ~800–1,500 triangles; 1 draw (+1 silhouette). About 1.1 m tall, head ~42% of height, chunky feet, no fingers, dark oval eyes with a highlight, no outlines. No AI-generated characters; a CC0 rigged base is the fallback only after its licence is verified.
- **Player:** a travelling coat in `actor.coat #c9654f` with a cream scarf and a satchel. The player is the loudest element on every ground and must contrast ≥3:1 with each region's ground.
- **4–6 core inhabitants from one kit** (the World Designer supplies who; this is how to make them distinct). Each changes at least **3 of 5 levers**, and every pair must differ in a squint test at the phone default zoom:
  - Height (0.9–1.35 m via torso and leg scale).
  - Head shape (round, tall oval, wide).
  - **Hair or hat mass**, the biggest silhouette lever.
  - One signature prop (held or worn, from the packs: lantern, ladder, fishing rod, book, broom).
  - An idle posture offset (lean, hunch, upright).
- **Expression set (C6/D2, in the S2 screenshots).** Eyes swap as part scale or visibility on the head bone: *open* (dark oval + highlight), *closed* (flat line, scaleY 0.1), *happy arc* (arc part), *wide* (×1.25, bigger highlight), *wet* (doubled highlight + a pale lower-lid sheen quad). Postures are bone offsets: *upright*, *slump* (spine −12°, head −10°), *lean-in* (spine +10°). Head tilt ±12° roll. Eyes are ≥6 px at zoom 12, so at default zoom the posture and tilt carry the read; eye swaps carry the close-up. **Moment staging test:** two characters 1.2 tiles apart at 3/4 view, camera eased to the nearest zoom step, one *wet* + *slump*, one *lean-in* + tilt. Budget: ≤+60 triangles, no new bones, 0 draws, inside the S2 ≤1 ms mixer pass.
- **Inhabitant palette:** two main colours plus one accent taken from their linked region's family, so where they come from shows at a glance. Never `glow.wonder` unless the story calls for it.
- **Creatures** are rigid primitives (capsule, icosphere, cone, flat wing quads) merged into one geometry with a part-ID attribute:
  - Creatures with **behaviour** use the actor path and count toward the **≤8 animated actors**.
  - **Ambient** creatures (gulls, moths, fish shadows, the 0.3 Could creature) animate entirely in the vertex shader (bob, hop, flap, orbit by part ID and instance phase). Each species is 1 draw in the ambient bucket and does not count as an actor.
  - Mystical creatures may carry `glow.wonder` emissive. Their silhouettes stay simple and readable (≤600 triangles).

## 7. Crops (stage counts: GAME_DESIGN §6)
Code recipes (stem, 2-triangle leaves, low icospheres), ≤150 triangles per stage, one InstancedMesh per crop-stage. Visual **keyframes** are listed below. A crop with *n* data stages maps stage *i* to the keyframe nearest `i/(n−1)`, dropping middle keys first. Every stage changes silhouette height or leaf count by 30–40% (GAME_DESIGN's non-colour cues).
- **Turnip** keyframes: seed mound → 2-leaf sprout → low leaf rosette → full rosette with a pale shoulder showing → **ready**: a white-to-violet bulb half out of the soil, leaves perked up, slow sparkle and bob (a static tick glyph under reduced motion). Warm greens, low and wide silhouette. A paused (thirsty) crop droops 8°.
- **Moonbean** keyframes: seed mound with a small stake → tendril on the stake → twining vine with 2 pods → full vine, pods swelling → **ready**: pods split, showing pale luminous beans. Cool silver-lilac leaves (`moonleaf #a9b4c8`) and a **tall, staked** silhouette, so it never reads like a turnip even in greyscale.
- **Moonbean night glow:** the pods' emissive mask × `nightGlow` × a condition uniform (the condition rule belongs to the Advocate and World Designer). Glow is in `glow.wonder`, with a 4 s pulse and per-instance phase. Ready pods also get one halo card each in the shared card mesh, capped at 24 visible, then sorted by distance. 0 extra draws. When the condition is not met the pods stay dim with a slight droop; never colour only.
- **Rules for future magical crops:**
  1. A new silhouette family (rosette, vine-on-stake, stalk, bush, hovering, crystal).
  2. Exactly **one** "magic tell" from a fixed menu: emissive pulse, condition colour shift, a shared-pool mote, or vertex motion (hover or spin).
  3. A ready cue that works without colour.
  4. A jar response through the existing uniforms.
  5. ≤150 triangles per stage and 0 new draws beyond its InstancedMesh.

## 8. Asset sets (V-09) and the atlas remaster
| Set | Packs / items | Rules |
|---|---|---|
| **Core** | **nature**; **noel** (winter: snowy pines, rocks, logs, bushes, chalets, snow fences, ice pillars/arches/caves, sleds, string lights, streetlight, benches, snowmen as story props); **beach-2** curated (docks, boats, raft, stilt cabins, 2 shops, seaweed, coral, fishing gear, palms capped, tables); **castle-low-poly** (houses, windmills, fountain, lanterns, braziers, flags, towers and walls as ruins); **construction** (hand tools, wheelbarrow, ladder, planks, sacks, bricks as Rebuild scaffolds); **street-furniture** selective (picket fences, benches, planters, lamp); **golf** set pieces (wooden fences, flowery arch, green windmill; no course blocks as terrain, D-018) | Every model goes through the remaster and `IslaMaterial`. LICENSES.md row and Credits entry before any public link. |
| **Conditional** | medieval-dungeon (observatory/sanctuary interiors, columns, urns, chest; mossy variant outdoors); candy-shop (held items and icons only); beach resort items (deck chairs, umbrellas) for a late "visitors return" milestone | Needs a DECISIONS.md entry before use. |
| **Quarantined** (festival-only, needs **Sensei sign-off**) | casino **dice, cards, fortune wheel** (×8–10 rescale, recoloured to the festival palette); noel gifts and baubles (recoloured, festival only, so they never read as one real-world holiday) | Not copied to `public/` until signed off and ledgered. |
| **Excluded** | **cardboard** (whole pack); **fall-guys** (whole pack, and the name appears nowhere); casino money and slot machines; street vehicles, signs and barriers; noel ski, slalom, road-barrier and warning-sign props and penguins (real-world sport/animal reads; the island gets original creatures); castle weapons, siege and archery; construction power tools and container; anything with a logo | Never shipped. |

**Remaster recipe changes (fantasy palette; data in `content/atlas-remaster.ts`, Architect's pipeline).** Dedupe by content hash, then recolour per pack, then emit per-region **atlas variants** (`models/<pack>/atlas.<variant>.webp`; base variants ≤0.6 MB WebP total on first load; other regions lazy-load on area change).
| Pack | HSV target (S / V) | Recolours | Variants |
|---|---|---|---|
| nature | 0.45 / 0.66 | none | hub, spring (blossom canopy), autumn (greens → amber/rust), winter (desaturated) |
| noel | 0.40 / 0.72 | 1024 → 512 downsample; ice cyan → `ice`; red/green festive accents → wood and slate | winter, starglass (observatory/sanctuary crystals) |
| castle | 0.42 / 0.68 | grey stone → `limestone`; blue/red roofs → `roof.moss`/`thatch` (hub), `verdigris` (observatory), `roof.sun` (summer-coast) | hub, coast, observatory |
| beach-2 | 0.45 / 0.72 | resort primaries damped; coral magenta/orange → peach/lilac; cabins → `whitewash` | coast |
| construction / street / golf | 0.42 / 0.66 | safety orange and blue → wood/ochre; metal greys warmed; golf orange towers → `limestone` | base |
| dungeon (conditional) | 0.35 / 0.48 | none | dark, mossy |
Each pack also gets an optional R8 **emissive mask** (windows, lanterns, starglass, braziers). **Acceptance:** golden-sheet test. Each core pack's contact sheet is rendered through pipeline + `IslaMaterial` at its region's key; mean S and V must be within ±0.05 of target, and Sensei signs the sheets off.

**Terrain** (D-018) is generated in code in the golf blocks' style: green top, rounded dark lip, warm earth sides with 2–3 strata bands per **1 m height step** (V-10). It uses integer levels plus ramp tiles, one merged geometry per 16×16 chunk, and a ground-type DataTexture with ±4% value noise. A 1 m step is nearly chibi height, so terraces near crop rows need ramps or stone steps, and the World Designer should keep tall level changes off the main farm.

## 9. Tokens (primitive → semantic; full set in `data/tokens.ts`)
| Token | Hex | Role |
|---|---|---|
| `sea.deep` / `sea.shallow` / `foam` | `#2f6f7a` / `#5fc4c0` / `#f4f1e4` | water (coast variant in §2) |
| `sand` / `sand.wet` | `#e8d3a5` / `#c9b07f` | beach |
| `earth` / `earth.dark` | `#9b6a42` / `#6b4630` | cliffs, paths |
| `soil.dry` / `soil.wet` | `#7a5236` / `#3f281b` | tilled tiles (wet 2.02:1 vs dry + sheen + furrows) |
| `wood` / `wood.dark` | `#a8754a` / `#6e4a33` | structures |
| `lantern` | `#ffc86b` | home, warmth, lit windows |
| `glow.wonder` | `#c8f0e0` (emissive core `#e8fff6`) | **magic only**: memory objects, landmarks, jars, Moonbean |
| `interact.ink` / `interact.cream` | `#3a2a3f` / `#fff4d6` | **reserved**: interaction ring and rim only |
| `actor.xray` | `#2b2545` | player silhouette only |
Region families are listed in §2. Hierarchy rule: the loudest elements are the player, the target ring, ready crops, `glow.wonder` and lit windows at dusk. The environment must never out-shout them.

## 10. Motion, readability and accessibility
- **Motion tokens:**
  - Durations: `dur.micro` 100 ms, `short` 200, `medium` 300, `long` 450, `bloom` 2500, `exhale` 4000.
  - Easings: `ease.enter (0,0,.2,1)`, `ease.exit (.4,0,1,1)`, `ease.standard (.4,0,.2,1)`, `ease.pop (.34,1.56,.64,1)` (harvest and landmark pulse only).
  - Stagger 60 ms, max 5. Ambient periods 2–6 s with random phase.
- **Action clips:** timings live in `data/actions.ts` (`{durationTicks, impactTick}`); the sim changes the tile at `impactTick`.
  - Idle 2.4 s; walk/run cycles 0.5/0.36 s.
  - Hoe: 120 ms anticipation, 90 ms strike, 200 ms recover.
  - Water 600 ms; plant/harvest 450 ms plus a 300 ms pop.
  - S2 pass: 8 actors with mixer and skinning ≤1 ms CPU on the low device.
- **Reduced motion** (`prefers-reduced-motion` or "Calm motion"):
  - Wind at 30% amplitude; particles and ambient creatures static or off; water foam as a static band.
  - Exhale and bloom become 600 ms crossfades; the ready bob becomes a static glyph.
  - Camera: no lead, no ease-out. The ring appears instantly.
  - Occluder fade and day/night are kept (functional and slow).
- **Interaction ring:** dual-tone, `interact.ink` 3 px outer plus `interact.cream` 2 px inner. Measured ≥3.75:1 on 8 grounds (grass 4.41, sand 9.03, soil 6.21, roof 3.75, sea 6.41, night grass 8.77). It must be re-measured on snow, `night` and `starglass` grounds before those regions ship.
- **Colour-only state is never allowed** (crop state, wetness, interactables, held vs released).
- **Contrast targets:** 4.5:1 for text, 3:1 for UI and large text. Touch targets ≥48 px. Colour-blind check (deuteranopia, protanopia) on every region palette and crop stage.

## 11. Honest critique: where the ambition meets a phone browser and a solo developer
1. **"Beautiful atmospheric lighting" vs a phone GPU.** Real volumetrics, SSAO, GI and bloom are out on phones. **Cheapest delivery:**
   - Sky-matched fog plus aerial perspective, which does about 70% of the work.
   - Tinted shadows, rim, baked AO, god-ray cards and lens haze.
   - The risk is fill rate. `IslaMaterial` at DPR 1.5 is heavier than stock materials, so the Low tier must strip it hard, and S1 must test the full shader, not a placeholder.
2. **"Distinct visual identity for every region" × 7 regions, solo.** Seven bespoke kits is impossible. Identity has to come from:
   - **Light** (a different held hour per region): free.
   - **Palette** (atlas variants): data, not models.
   - **One hero prop family per region** from the packs.
   - **One particle**.
   No new modelled kits except crops and characters. The honest risk is that pack reuse shows (castle stone in three regions), so the recolours and the lighting have to carry it.
3. **"Satisfying animations" vs ≤8 actors and no animator.** Satisfaction comes from **response timing** (anticipation, impact on the tick, a pop) and environmental reaction (grass push, soil spray, the crop bob), not from clip count. Code-keyframed clips are enough if the timings are tuned with friends in S2/S3.
4. **Perspective vs tap accuracy.** Top-of-screen tiles are about half the height of centre tiles. If S1 fails, raise the pitch or narrow the FOV before considering orthographic.
5. **Held light could read as "broken" rather than "kept".** Players may think a frozen sun is a bug. Suspended particles and slowed wind must make the stillness look deliberate and beautiful. Test it with friends in 0.3 via the held edge.
6. **Scope:** 0.3 needs only the hub grade, one held edge, Turnip (Moonbean as a Should) and the bloom wave. Region identities beyond that edge are post-0.3. Do not polish regions the build doesn't contain.

## 12. Open questions for Sensei
1. Held light: each held region frozen at its own hour of light. Confirm, or keep seasons only.
2. Noel Christmas iconography (baubles, gifts) festival-only, and ski gear and penguins excluded. Confirm.
3. Casino dice, cards and fortune wheel for a festival: sign-off when that festival is scheduled.
4. Phones: landscape-tuned with portrait playable (GAME_DESIGN's recommendation) vs portrait-first, since portrait makes the perspective tap problem harder.
