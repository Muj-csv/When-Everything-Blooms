# Chief Architect Rulings after Round 2 (binding for Round 3 and all docs)

Status: proposals to Sensei unless marked (Sensei) = already decided by the owner. Nothing here starts production code.

## Settled by the owner (interview)
Web browser · real 3D with fixed iso camera · single-player first, co-op not blocked · PC and touch equal · cozy + gentle mystery · solo, long-term, phased, friend playtests.

## R-01 Concept: owner decides
Three concepts go to Sensei: **Pasintabi** (Filipino homecoming, spirits, fiesta), **Keeper of Small Weathers** (invented culture, frozen seasons), **Low Tide Post** (tides and late letters).
Chief Architect recommendation: **Pasintabi**. It has the strongest identity and differentiation, the lowest dependence on unknown-licence packs, the fog is a cheap phone-friendly progress signal, and it matches the owner's stated creative interests. Fallback: Low Tide Post.
Docs must keep the **core systems concept-agnostic** (restoration, farming, day, input, save). Concept-specific content goes in `docs/design/WORLD.md`, with Pasintabi written out in full as the recommended option and the others summarised.

## R-02 Engine and architecture
three.js (pinned version) + TypeScript strict + Vite. Sim/render split: the three.js-free simulation core changes state only through Commands and emits Events, with a seeded RNG and fixed tick. 1 m tile grid, 16×16 render chunks. In-house grid collision + A* tap-to-move; no physics engine, no ECS library. DOM overlay UI (Preact allowed; justify it in ARCHITECTURE.md). In-game editor mode for authoring after the PNG-map bootstrap.

## R-03 Camera: decided by spike S1, with screenshots to Sensei
Both projections are built behind one camera rig. Default candidate: 20° FOV perspective, 40° pitch, 45° yaw, with an orthographic toggle. S1 runs the blind screenshot comparison and the tap-accuracy test. Sensei picks (it is art direction). A tie goes to orthographic.

## R-04 Occlusion
Player silhouette and per-instance dither-fade of occluders are both built in S1 (grid lookup). Ship both in 0.3 if S1 passes its frame-time gate; otherwise silhouette only.

## R-05 Performance budget (mid-range phone)
Draw calls: target ≤80, hard cap ≤150. ≤150k visible triangles. ≤5 MB first download. ~5 s to playable on 4G. DPR cap 1.5, one shadow map. Quality tiers Low/Mid/High.
Asset fact (measured by the Chief Architect): 677 GLBs = 25.5 MB; embedded images 18.3 MB, but only 52 unique images (4.0 MB), so 14.3 MB (56%) is duplication that the pipeline removes.

## R-06 Art pipeline and material
One pipeline. The Architect owns the code (gltf-transform: dedupe, strip, bundle, manifest). The Artisan owns the remaster data (per-pack atlas recolour recipe) and `IslaMaterial`, the single material factory every loader uses. No post-processing on phones.

## R-07 Characters
Procedural rigid-part chibi built in code, skinned, one character kit with gameplay timings in data. No AI-generated characters. A CC0 rigged base is the fallback, only after its licence is verified. Max 8 animated actors on screen.

## R-08 First friend build "0.3 First Harvest" (target end of week 6 at ~10 h/week)
- **Must:** procedural terrain, character and crop; PC and touch input with auto-tool ("point at the thing"); till → plant → water → sleep → harvest; sell box and seed shop; day/night with Day 1 starting 15:00; day length is a data value starting at 10–12 min; no stamina; crops pause rather than die; **one Repair-type restoration about 15–20 min in that ends in a "Remember" card** (DOM card, renderer still, about 3 lines), which is also the mystery hook; versioned save/load in IndexedDB with export; bug-report button and build stamp; onboarding hints.
- **Should:** a second crop.
- **Won't (moves to 0.3.1 or later):** talking villager, crafting system, rain, fishing, decoration, animals, seasons.
- Slice size: ≤ about 48×36 playable tiles (areas 1–3 of the chosen concept's map). **One new hero model at most** (Pasintabi: bahay kubo, with the stilt-cabin fallback). Exactly which structure the first restoration is depends on the concept. World Designer names it per concept.
- Stamina is revisited at the week-6 gate using playtest evidence.

## R-09 Spikes and gate G0 (end of week 2), before feature work
S1 render/perf on a **full 80×64 greybox** (both cameras, occlusion, iPhone Safari + low-end Android, budget above). S2 character kit (look + walk/idle/tool timings). S3 touch controls with 3 friends (tested at the week-3 playtest). S4 licence ledger (`LICENSES.md`; Sensei supplies sources). Playtest links stay **private/unlisted until S4 is complete**. Self-host the Draco decoder.

## R-10 Excluded from shipping
The cardboard box-head characters (all three), any use of the "fall-guys" name, and assets without a verified licence in public builds. Quarantined: cardboard, fall-guys, casino money/slots, street vehicles/signs, construction power tools/container, castle weapons/siege.

## R-11 Culture
For any Filipino-inspired content: a fictional island in an unnamed lowland region, a community harvest fiesta rather than religious mechanics, terraces not presented as Ifugao heritage, a glossary, and Sensei validates every Tagalog line and the World Designer's culture checklist. Each playtest asks whether anything felt fake or touristy.

## R-12 Docs ownership for Round 3 (one writer per file)
| File | Owner |
|---|---|
| `ARCHITECTURE.md` | Architect |
| `docs/design/ART_DIRECTION.md` | Artisan |
| `GAME_DESIGN.md` (concept-agnostic systems, loop, day, input, HUD, progression) | Advocate |
| `docs/design/WORLD.md` (3 concepts, Pasintabi in full, island layout + map, culture checklist, first-restoration per concept) | World Designer |
| `ROADMAP.md` | Strategist |
| `TESTING.md` and `LICENSES.md` (ledger template) | Skeptic |
| `docs/research/REFERENCE_GAMES.md` | Scout |
| `DECISIONS.md`, `TASKS.md`, `CHANGELOG.md`, `CLAUDE.md`, `ASSETS.md` | Chief Architect only |
