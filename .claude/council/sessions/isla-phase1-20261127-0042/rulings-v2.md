# Rulings v2: "When Everything Blooms" (binding; supersedes rulings.md where they differ)

Source: Sensei's final creative direction, `docs/brief/03-final-creative-direction.md` (read it in full). **(S)** = Sensei decided. **(CA)** = Chief Architect ruling; agents may dissent in their reply but must follow it in their doc.
Pasintabi is retired. Its doc is archived at `docs/archive/pasintabi-WORLD.md` (history only; reuse structure, not content). All Filipino-specific content, terms and R-11 culture rules are removed from active docs.

## V-01 Identity (S)
Concept = Keeper of Small Weathers; title **When Everything Blooms**. An original mystical fantasy world: its own traditions, creatures, architecture, history and mythology, with invented terminology. English is the primary language. Tone: natural, charming, occasionally funny, emotionally intelligent, not over-poetic. The title's deeper meaning (relationships, healing, acceptance, moving on) is never explained in the intro and lands at the ending. The protagonist is an ordinary newcomer (not a chosen one), named by the player, with a fixed look and gender-neutral text. Customisation comes later.

## V-02 Season model: "the year grows back" (CA proposal, flagged to Sensei)
Four seasons are kept (S). Regions start each **held** in one season (S). Proposal for how the calendar works:
- The **hub** (farm + settlement) is the one place where time moves. At the start its year has only **one season** (early spring), which repeats.
- Restoring a region's **ancient landmark** (S: landmarks) releases that region's held season back into the year. The hub calendar gains that season, and the region starts cycling naturally.
- Progression is therefore the year itself growing: spring → spring+summer → … → four seasons. This ties to the narrative seed (S): someone loved those moments too much to let them end, and restoring them means letting each moment go.
- Seasonal crops, festivals and region visuals unlock as seasons return. This also spreads the four-season content load over the whole game.
Agents design to this model. Sensei confirms or rejects it.

## V-03 Weather jars (S: signature mechanic)
A jar bottles a small, local, temporary piece of a region's held weather and carries it elsewhere: for example, first rain waters a field, frost-light makes Moonbeans sprout, warm haze dries a path, autumn mist calls a shy creature. Design rules (CA):
- **Local and temporary.** A jar affects an area of about 3×3 to 5×5 tiles for the rest of the day. No global weather control.
- Jars connect the five systems Sensei listed (farming, puzzles, creatures, exploration, weather) **one connection at a time**: at most one new jar type per build after 0.3.
- **Render rule:** a jar effect is a per-tile tint/uniform change plus at most one small particle emitter, inside the R-05 ambient budget (≤6 draws). No full-screen effects on phones.

## V-04 First playable build "0.3" scope, in Sensei's priority order (S + CA)
1. **Polished miniature environment:** the hub slice (≤ about 48×36 tiles) with at least one **held-region edge visible** (e.g. a winter hedge line or autumn treeline beyond the farm, made from noel/nature props, a tint and a fog edge). Must.
2. **Responsive movement and interaction** (auto-tool, tap-to-move, WASD). Must.
3. **Satisfying farming loop: Turnip** (Must). **Moonbean** (Should). It is a mystical crop tied to environmental conditions; the Advocate and World Designer define its rule, and it must work without jars if the jar slips.
4. **One meaningful restoration** (Repair flow → Remember card). Must.
5. **One intriguing narrative discovery** (an object plus a memory: e.g. a broken bell, a preserved flower, an unfinished letter). Must.
6. **Minimal weather-jar prototype:** ONE jar type, ONE effect. **Should**, behind the S1/G1 performance gate. Cut first if over budget.
7. **Reliable saving and responsive controls.** Must.
Still Won't in 0.3: talking villagers, crafting system, festivals, creatures with behaviour (one purely ambient creature is a Could), seasons cycling, romance (out of scope entirely per S).

## V-05 Inhabitants and creatures (S, with CA scoping)
Every significant NPC needs personality, routine, relationships, struggles, growth and a link to the island; no pure quest-givers or shopkeepers (S). **CA scoping:** depth over count. Plan 4–6 core inhabitants for 1.0, introduced one at a time, each with a full arc; supporting background characters may be simpler. Friendship system, no romance. Creatures: original, each with an ecosystem purpose and behaviour; no combat. The R-07 character tech (procedural chibi kit, ≤8 animated actors) still applies, so creature designs must be buildable with the same kit or simple rigid parts.

## V-06 Festivals (S)
Original festivals unlock as the island recovers, as milestones not scheduled chores. Sensei's seeds: Night of a Thousand Lanterns, Festival of First Rain, Gathering of Falling Stars, Longest Bloom. The World Designer refines them and ties each to a released season.

## V-07 Regions (S seeds, World Designer owns names and layout)
Seeds: enchanted spring meadow · everlasting autumn woodland · sunlit coastal settlement · forgotten winter village · abandoned celestial observatory · secluded mystical sanctuary, plus the hub/farm. Use these **IDs** in all docs until names are final: `hub`, `spring`, `summer-coast`, `autumn`, `winter`, `observatory`, `sanctuary`. Each region gets a distinct visual identity (S).

## V-08 Camera and look (S)
**Perspective diorama** is chosen (S). It supersedes R-03's screenshot pick. S1 still measures performance and tap accuracy; orthographic stays only as an emergency fallback if perspective fails S1. Storybook, magical, handcrafted miniature; atmospheric lighting. **CA:** atmosphere comes from IslaMaterial (sky gradient, height fog, tinted shadows, rim/AO) on phones. Optional post-processing (e.g. tilt-shift depth-of-field, soft bloom) is allowed **only on the desktop High tier**, never required for the look.

## V-09 Assets, licences and deployment (S + CA)
Sensei states the packs are open-source and the playtest will be a public deployment link, shared first with chosen friends. **CA:** open-source licences still differ (some require attribution, some forbid redistribution of raw files). Before the link is posted anywhere public: `LICENSES.md` records the source URL and licence for every shipped pack, and an in-game **Credits** screen lists the required attributions. Independent of licence: the cardboard pack and the "fall-guys" name never ship (logos/trademark). Casino: dice, cards and fortune wheel are allowed as festival props with Sensei's sign-off; money and slot machines are excluded. Noel becomes a **core** pack (winter region).

## V-10 Canonical numbers (CA; fixes reviewer contradictions; ARCHITECTURE.md is the source)
- First download ≤5 MB (hard). Time to playable: target 5 s on 4G, hard cap 10 s.
- Frame time: desktop p95 ≤16.7 ms. Mid phone p95 ≤33 ms (≥30 fps). Low Android p95 ≤40 ms (floor). Tier auto-detect over the first 5 s; auto-drop on sustained low FPS (D-022). DPR cap 1.5 on phones, 2.0 allowed on desktop High.
- Draw calls ≤80 target / ≤150 hard cap; ≤150k triangles.
- S1 time-box ~16 h (cut order: dither first); G0 may slip one week.
- 0.3 target week 6, communicated as weeks 6–8. Cut order per D-020, with the jar prototype first in line.
- Test hook: `window.__isla`, present in dev/test builds only (ARCHITECTURE wins).
- Saves: canonical on sleep, on restoration completed and on area change; snapshot on hide.
- Restoration: Repair = instant completion with a transformation moment; scaffold stages are for Rebuilds only (GAME_DESIGN wins).
- Crop stages are data-driven per crop (GAME_DESIGN owns the numbers; ART and ROADMAP reference it, not their own counts).
- Height levels: 1 m steps (ARCHITECTURE wins).
- Restoration never costs coins.
- No personal details about the owner in project docs beyond name and role.

## V-11 Ownership this round (one writer per file)
| File | Owner |
|---|---|
| `docs/design/WORLD.md` (new: world bible, regions, layout and map, mystery spine, inhabitants, creatures, festivals, terminology, memory objects, first-build slice) | World Designer |
| `GAME_DESIGN.md` | Advocate |
| `docs/design/ART_DIRECTION.md` | Artisan |
| `ARCHITECTURE.md` | Architect |
| `ROADMAP.md` | Strategist |
| `docs/research/REFERENCE_GAMES.md` (append a new section) | Scout |
| `TESTING.md`, `LICENSES.md` + a design challenge review | Skeptic (runs after the others) |
| `DECISIONS.md`, `ASSETS.md`, `CLAUDE.md`, `TASKS.md`, `CHANGELOG.md`, GDD doc | Chief Architect |
