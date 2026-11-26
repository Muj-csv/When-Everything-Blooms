# ASSETS.md — Asset Inventory & Integration Guide

Owner: Asset Specialist (Chief Architect, Phase 1). Source: 13 zips uploaded 2026-11-27, unpacked read-only at `/home/claude/assets/<pack>/`.
Visual reference: one labelled contact sheet per pack in `docs/reference/contact-sheets/<pack>.png` (each tile shows name and W×H×D bounding size in the model's own units).

## 1. Summary

- **677 `.glb` models in 12 packs**, plus 26 procedural candy shaders (`candy-shop/*.js`) and one three.js reference project (`little-elsewhere-pocket-world`).
- All 677 are **Draco-compressed** (`KHR_draco_mesh_compression`). three.js needs `DRACOLoader`, and the decoder files must ship with the game.
- **Style:** stylised low-poly with flat or soft gradient colour. Most packs use **one tiny palette-atlas texture** (512² PNG or ~25 KB JPEG) and a single material, so they batch well and look related.
- **No skinned/rigged characters.** 33 files contain simple node animations (spinning wheels, windmill blades, trap motion, a chest lid).
- **Poly budget is web-friendly:** median 160–2,600 triangles per model; worst case about 13.5k.
- **Texture duplication (measured):** the 677 files total 25.5 MB. Embedded images make up 18.3 MB of that, but there are only **52 unique images (4.0 MB)**, so 14.3 MB (56%) is duplicate data. The build pipeline strips it (D-012).
- **Correction after council R1 (Artisan):** golf modular blocks don't fit the 1 m grid. Terrain is generated in code in their style, and golf pieces are used only where they fit (D-018).

## 2. Pack-by-pack

| Pack | # | Median tris | Native scale | Island fit | Best use in our game |
|---|---|---|---|---|---|
| **nature** | 72 | 900 | ~1 u ≈ 1 m | ★★★★★ | Backbone: trees (incl. orange autumn trees, bare trees, snowy pines 10–12), grass, flowers, rocks, logs, potted plants, overgrown **plant-ruins** |
| **beach-2** | 77 | 1,800 | ~1 m | ★★★★★ | Coast: 13 palms, boats/rowboat/raft/sailboat, docks, cabins on stilts, **2 market shops**, coral, seaweed, fishing rods & floats, buoys, picnic tables |
| **castle-low-poly** | 44 | 2,600 | ~1 m | ★★★★ | **Village houses** (blue/red roof, single and packs), windmills (animated), fountain, lanterns, braziers, flags, watchtowers, walls as old ruins. Weapons/sieges are off-theme. |
| **noel** | 99 | 1,200 | ~1 m | ★★★★★ (core, D-028) | **Winter region / winter season set**: snowy pines/rocks/logs/bushes, chalets, ice caves/pillars (a frozen mystery area?), sleds, snowmen, gifts, string lights (also usable for festivals) |
| **golf** | 97 | 740 | ~1 m | ★★★ | 78 modular **grass-on-earth blocks**: reusable as terraced cliffs, plateaus and raised garden beds once flags/holes are hidden. Wooden fences, flowery arches, orange cottage towers, windmills. |
| **medieval-dungeon** | 23 | 800 | ~1 m | ★★★ | **Hidden ruins / caves**: walls, columns, door frame, urns, barrels, chests (animated lid), chains, torches. Traps work as puzzle mechanisms. |
| **construction** | 49 | 1,070 | real-size, small (0.1–0.5 m tools) | ★★★ | **Player tools** (axe, shovel, hammer, saw, wheelbarrow, ladder), building-site props for restoration projects (bricks, cement bags, planks, pallets). Container/power tools are off-theme. |
| **street-furniture** | 42 | 1,000 | ~1 m (billboards ~25 m) | ★★ | Selective: benches, lamps, mailbox, trash can, planter, hydrant. Buses, cars and traffic signs are modern-city and break the island fantasy. |
| **casino** | 31 | 1,070 | tiny (0.02–0.2 u) | ★★ | Festival/minigame props: dice, cards, fortune wheel (animated), lottery cage. Needs ~×8–10 rescale. Slot machines and cash are off-theme. |
| **candy-shop** | 26 | 770 | real candy size (cm) | ★★ | Sweets-stall goods and treats/gifts. Meshes are **untextured white**; colour comes from the paired `.js` shader (`applyCandy(scene,{color})`, 1–7 flavour colours each, written for three r186). |
| **fall-guys** | 50 | 1,800 | ~1 m | ★ | Saturated plastic obstacle-course look clashes. Hot-air balloons, inflatable flamingo, beach balls and bumpers could serve a festival or event only. |
| **cardboard** | 67 | 160 | mixed (mats ~24 m) | ★ | Different art style (photo-textured cardboard, hand-drawn). Possible use: a kids' "cardboard play-fair" event or the shop-sign style. Two robot boxes carry an Amazon logo, so **don't ship those**. |

## 3. Animations available (node animations, no skeletons)

windmill, windmill-02 (blades) · fortune-wheel · slot-machine-02 · outboard-01/02 (propellers) · axe/spear/spike traps · chest-01 (lid) · rotating-hammer, spinners, floating-bumper, giant-ball (fall-guys) · golf obstacle blades ×4 · cardboard karts, clouds, plane, tree · street vehicles' wheels.

## 4. Gaps (must be made, generated or sourced)

| Priority | Missing | Notes / options |
|---|---|---|
| **Critical** | Player character and villagers (rigged, walk/idle/tool animations) | None in the packs. Decided (D-013): procedural skinned chibi kit built in code; a CC0 rigged base only as a licence-verified fallback; no AI-generated characters. |
| **Critical** | Crops and growth stages (seed→sprout→mature→harvest) | None. Low-poly crops are simple enough to generate procedurally, matching the palette. |
| **Critical** | Terrain: ground tiles, tilled soil, sand, water, cliffs, paths | All procedural (tile mesh + shader, D-018), which also enables per-region season tinting. Golf blocks only as props where they fit the grid. |
| High | Farm animals and pets | Only penguins (noel). |
| High | Watering can, hoe, fishing gear, fish | Shovel/axe/hammer exist; fishing rods exist (beach). |
| High | House interior furniture and decor | Only benches, tables, barrels, chests, planters. Decoration is a core loop, so this needs a plan. |
| Medium | UI icons for every item | Can render icons from the 3D models automatically (we already have the contact-sheet renderer). |
| Medium | Audio (music, SFX, ambience) | None supplied. |

## 5. Consistency risks

1. **Scale.** Packs disagree (casino/candy are cm-scale, cutting mats 24 m). **Rule: 1 world unit = 1 metre = 1 farm tile.** Each pack gets a scale factor in the asset manifest; never scale ad-hoc in scene code.
2. **Style.** Nature, beach, castle, noel, golf, dungeon, construction and street share one flat-gradient palette approach and sit together well. **Cardboard and fall-guys do not.** Quarantine them to optional events.
3. **Era.** Street-furniture vehicles and signs, casino slot machines and cash, and construction power tools/container read as modern-urban. Exclude them by default.
4. **Lighting.** Packs were authored for neutral light. A shared toon/soft-lambert material override plus global colour grading (time of day, season) will unify them better than leaving each pack's material as-is.
5. **Naming.** Duplicate suffixes (`-2`, `-02-2`), typos (`obstalcle-02`, `skipes`, `hot-hair-balloon`, `pinguin-01`, `qddq`). The manifest maps clean IDs to raw paths, so raw names never appear in game code.

## 6. Creative re-use ideas (beyond intended purpose)

- Golf modular blocks → island terraces, garden beds, cliff edges.
- Castle walls/towers, partly sunk and overgrown with nature `plant-ruin` / bramble → the **old settlement ruins** the player restores.
- Noel ice caves/pillars → a frozen mystery grotto, or the winter version of the cove.
- Dungeon traps → mechanisms in ruin puzzles (pressure plates, gates).
- Casino fortune wheel / dice / lottery cage → fiesta and festival minigames.
- Candy shader system → seasonal sweets as gifts, and a general recolour approach for crops/flowers.
- Beach cabins on stilts → fishing village; lifeguard chair → lookout.
- String lights (noel) → year-round festival dressing.
- Construction bricks, planks and cement → visible "restoration in progress" stages before a building is completed.

## 7. Integration rules (binding)

- Assets stay outside `src/`. Only a curated subset is bundled into `public/assets/` by the pipeline (ARCHITECTURE.md §14) by a script, with a generated `asset-manifest.json` (id, path, pack, scale, footprint, tags, collision type, season variants).
- Load with `GLTFLoader` + `DRACOLoader`; clone from a cache; instance repeated props (`InstancedMesh`) where possible.
- Every placed object declares a **footprint in tiles** for placement and collision.
- Excluded from shipping: cardboard and fall-guys packs (whole). Casino: dice, cards and fortune wheel are festival props only with Sensei's sign-off; money and slots are excluded. Excluded by default: street vehicles/signs, construction power tools/container, castle weapons/siege. Any exception is logged in `DECISIONS.md` (D-028).
