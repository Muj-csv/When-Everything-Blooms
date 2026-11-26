## Scout Position — Cozy-game design principles for Isla

**Core recommendation:** Build Isla as a "restore the place by hand" game, not another farm-and-sell sim. Copy Stardew's bundle-style restoration spine and Fields of Mistria's low-pressure time and stamina handling, and make the restoration physical and visible with the construction and ruin assets we already own. Keep time pressure soft and visible (no hidden timers, no real-time-clock gating), and put the mystery in the places and objects, not in menus.

**Key argument:**
Every well-regarded cozy game in the sample uses one repeating loop with a clear goal beyond it. In Stardew that goal is the Community Center: finishing bundles makes Junimos repair the building and, symbolically, the town ([Glasier, GDC Narrative Review 2023](https://media.gdcvault.com/gdc2024/GNR/Papers/brooke+glasier+-+game+narrative+review+2023+-+stardew+valley!.docx.pdf)). Mistria opens with a quest to restore a damaged town and is described as rarely going long without a quest or cutscene ([Punished Backlog](https://punishedbacklog.com/fields-of-mistria-early-access-review/)). Coral Island's restoration was criticised by one reviewer as too passive, because things repair themselves instead of being player-driven projects that need materials ([Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/)). That gap is our opening, because our construction pack (bricks, planks, cement bags, pallets, ladders, wheelbarrow) and castle-ruin plus overgrowth pieces can show a building in visible stages. Pressure is where cozy games most often fail. Stardew's early game is not cozy at first, because stamina is low and the day feels like a race to bedtime ([Kotaku](https://kotaku.com/stardew-valley-beginner-guide-patch-update-cozy-1851688289/2)). Mistria added adjustable day speed and stamina-refunding perks ([Gardiner Bryant](https://gardinerbryant.com/is-early-access-usually-this-good-my-thoughts-on-fields-of-mistria.md)). Dredge's hidden quest timers were removed within about three days of launch because they were the top source of negative reviews ([PC Gamer](https://www.pcgamer.com/au/dredge-dev-says-a-mechanic-that-killed-npcs-without-warning-if-you-let-them-go-hungry-lasted-for-about-3-days-after-the-games-launch-before-they-patched-it-out-because-people-fcking-hated-it/)). Mystery works best when it sits on top of a calm routine (Dredge: calm day, foggy night; [Game Developer](https://www.gamedeveloper.com/design/trawling-in-the-deep-how-black-salt-games-made-spooky-fishing-rpg-i-dredge-i-)) and is told through objects (Unpacking; [Game Developer](https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items)). For the web, the budgets are tight but our Draco-compressed, single-atlas, low-poly assets fit them if we instance and batch. The widely cited mobile target is under about 100 draw calls and about 100k vertices ([Utsubo](https://www.utsubo.com/blog/threejs-best-practices-100-tips)).

**Risks if ignored:**
- **A generic farm sim.** Crops, sell, upgrade is table stakes and Mistria and Coral Island already do it with far more content. Without a physical restoration loop and a place-based mystery, Isla has no reason to exist next to them.
- **Stress and punishment dressed up as cozy.** Hidden timers (Dredge), a real-time clock that locks content to a weekday (ACNH turnip seller; [Looper](https://www.looper.com/205372/big-problems-animal-crossing-new-horizons-needs-to-fix)), or a time-sensitive mine run (Coral Island) will lose phone players with short sessions and friends who play asynchronously.
- **An empty or slow start.** ACNH was criticised for an island that feels empty and amenities that arrive only after days ([AV Club](https://www.avclub.com/animal-crossing-new-horizons-deserted-island-is-a)). With no rigged character assets yet, we are especially exposed to a lifeless first hour.

**Dependencies on other agents' domains:**
- **Game design:** day length, stamina model and pass-out rule, first-30-minute script, and the restoration ledger (the bundle equivalent). I recommend the soft-pressure rules below, but numbers are theirs.
- **World/narrative:** the mystery's shape. Per CLAUDE.md, creative identity goes to Sensei with options. The Filipino-grounded option (differentiator 5) is Sensei's call.
- **Art:** restoration visual stages need a readable "before / scaffolded / done" language from construction, castle, and nature pack props. The asset gaps (characters, crops, terrain, interior decor) cap cast size and decoration scope.
- **Architecture:** the phone budget (draw calls, texture memory, KTX2, quality ladder, pause/save anywhere, no wall-clock dependence) is a design constraint, not a late optimisation.
- **Scope (Strategist):** a small hand-authored island and cast follows A Short Hike and Dredge precedent. Feature-count is the main way solo projects fail.

---

## Appendix A — Research findings

### A1. Games chosen and why
Stardew Valley and Fields of Mistria (required), plus **Animal Crossing: New Horizons** (island, slow unlocks, real-time clock), **Coral Island** (island/ocean restoration, closest premise), **A Short Hike** (tiny open world, solo scope, exploration), **Dredge** (cozy plus mystery, time-of-day pressure), **Unpacking** (environmental storytelling), and a light pass on **Spiritfarer** (emotional tone, relationships). Not researched (time box): Sun Haven, Ooblets, Lake.

### A2. Loops and day structure
- **Stardew:** Barone wanted a small, focused world where one area changes across seasons and townspeople change over years, and he left some strangeness and secrets deliberately unexplained ([Kotaku interview](https://kotaku.com/the-past-present-and-future-of-stardew-valley-1766238624)). The daily loop is farm, forage, mine, talk, sleep. Long-term structure comes from the Community Center bundles (see A4).
- **Mistria:** daily watering, animal feeding, town visits; weekly Saturday market and Friday inn night; four annual festivals; request-board fetch quests and mines; seasons change music, visuals, items ([Punished Backlog](https://punishedbacklog.com/fields-of-mistria-early-access-review/)). Quests and tasks have no time limits ([Gardiner Bryant](https://gardinerbryant.com/is-early-access-usually-this-good-my-thoughts-on-fields-of-mistria.md)). It left Steam early access with 1.0 on 5 Aug 2026 after two years, adding marriage, finishing the Town Repair questline, and cloud shadows with no gameplay effect ([GamesRadar](https://www.gamesradar.com/games/simulation/beloved-anime-inspired-life-sim-fields-of-mistria-adds-marriage-kids-and-cloud-shadows-in-long-awaited-1-0-update-after-2-years-in-early-access/)). Note that "atmosphere-only polish" like drifting cloud shadows was worth a headline.
- **Dredge:** Go out, get fish, sell, upgrade, go out again and risk the night. A spatial inventory turns packing into a small puzzle. Time is the resource, since travel burns daylight ([Game Developer](https://www.gamedeveloper.com/design/trawling-in-the-deep-how-black-salt-games-made-spooky-fishing-rpg-i-dredge-i-)).
- **A Short Hike:** a tiny open world built to feel free yet manageable for one person; mini-games (fishing, boating, a volleyball-like game) sit on side routes to break up the hiking ([PlayStation Blog](https://blog.playstation.com/2021/08/05/crafting-a-tiny-open-world-a-look-behind-the-scenes-at-the-creation-of-a-short-hike/)).

### A3. Energy and time pressure
| Game | What it does | Evidence |
|---|---|---|
| Stardew | Max energy starts at 270; reaching 0 makes you exhausted (slow, can't cast a rod); passing out at -15 ends the day and costs 10% of money (cap 1,000g) if outside; bed by midnight restores fully, later is penalised up to -50% at 2am | [Stardew Wiki: Energy](https://stardewvalleywiki.com/Energy) |
| Stardew early game | Feels un-cozy at first: low stamina, scarce food, a race to bedtime | [Kotaku](https://kotaku.com/stardew-valley-beginner-guide-patch-update-cozy-1851688289/2) |
| Mistria | Perks refund stamina so farming drains less; adjustable day speed added later; no quest time limits | [Gardiner Bryant](https://gardinerbryant.com/is-early-access-usually-this-good-my-thoughts-on-fields-of-mistria.md) |
| Coral Island | Option to slow the day timer exists; but the mines hide the exit under a random rock and save only every five floors, so running out of stamina or time means redoing floors (one reviewer, PS5) | [Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/) |
| Dredge | Dropped a fuel system (felt like a pointless button or a punishing chore); made daylight the resource; night is the tension. Hidden 10-day NPC timers were patched out in about 3 days | [Game Developer](https://www.gamedeveloper.com/design/trawling-in-the-deep-how-black-salt-games-made-spooky-fishing-rpg-i-dredge-i-), [PC Gamer](https://www.pcgamer.com/au/dredge-dev-says-a-mechanic-that-killed-npcs-without-warning-if-you-let-them-go-hungry-lasted-for-about-3-days-after-the-games-launch-before-they-patched-it-out-because-people-fcking-hated-it/) |
| ACNH | Real-time clock; the turnip seller appears only Sunday mornings, so missing her costs a week | [Looper](https://www.looper.com/205372/big-problems-animal-crossing-new-horizons-needs-to-fix) |

**Synthesis:** pressure that is visible, optional, forgiving and adjustable is accepted (Mistria, Coral Island slow-timer). Pressure that is hidden, irreversible or tied to the wall clock draws backlash (Dredge, ACNH).

### A4. Progression and unlock pacing
- **First 30 minutes:** Mistria starts with a restoration-flavoured guild quest and keeps events coming ([Punished Backlog](https://punishedbacklog.com/fields-of-mistria-early-access-review/)). Stardew opens with a task to meet every resident ([Glasier](https://media.gdcvault.com/gdc2024/GNR/Papers/brooke+glasier+-+game+narrative+review+2023+-+stardew+valley!.docx.pdf)). ACNH is the counter-example: only six residents at the start, two of them with little to do, so early chores feel like grinding numbers ([AV Club](https://www.avclub.com/animal-crossing-new-horizons-deserted-island-is-a)).
- **First week:** ACNH's museum, shop, river crossings and shovel arrive only after days, which the reviewer called stalling ([AV Club](https://www.avclub.com/animal-crossing-new-horizons-deserted-island-is-a)). Lesson: give a new verb or area every one or two in-game days early on.
- **First season:** Stardew's season-long arc is the Community Center (a room per theme, completed bundle by bundle) ([Stardew Wiki: Community Center](https://stardewvalleywiki.com/Community_Center)). Mistria and Coral Island use a town ranking (Renown / rank) that Coral Island's reviewer found too slow ([Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/)).
- **Gap I could not source:** exact per-game first-hour timelines. I did not find a devlog or postmortem with those; this is from reviews only.

### A5. Restoration and bundle-style goals
- **Stardew bundles:** each Golden Scroll asks for specific offerings. A completed bundle is carried into the hut by a Junimo, a completed room earns a star above the mantle, and the full set triggers a reopening ceremony. The fish-tank bundle turns a broken tank into a working one, so the reward is something you can see ([Stardew Wiki](https://stardewvalleywiki.com/Community_Center)). The alternative path, paying Joja, replaces the building with a warehouse, and Barone says he would make that choice less black-and-white if he made the game again ([GamesRadar](https://www.gamesradar.com/games/simulation/if-i-made-stardew-valley-again-i-would-try-to-be-a-little-more-nuanced-eric-barone-says-the-community-center-versus-jojamart-battle-was-too-black-and-white)).
- **Coral Island:** museum donations and lake-goddess offerings raise rank; the graveyard and recycling centre fix themselves as you progress, which one reviewer wanted to be material-driven player projects ([Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/)).
- **Takeaway:** "turn in items, watch a place change" is proven, and the visible payoff matters more than the turn-in. The proven gap is physical, player-driven stages.

### A6. Relationships and villagers
- **Stardew:** friendship comes from conversation, gifts, favours and festivals. The Glasier review calls gifting useful but exploitable (universally loved items make it transactional) and singles out Shane's arc, delivered through repeated interaction and a heart cutscene ([Glasier](https://media.gdcvault.com/gdc2024/GNR/Papers/brooke+glasier+-+game+narrative+review+2023+-+stardew+valley!.docx.pdf)).
- **Mistria:** praised for distinct personalities, group conversations at the inn, and heart-event cutscenes ([Punished Backlog](https://punishedbacklog.com/fields-of-mistria-early-access-review/)), colour-coded gift hints ([Gardiner Bryant](https://gardinerbryant.com/is-early-access-usually-this-good-my-thoughts-on-fields-of-mistria.md)).
- **Coral Island:** over 40 named residents with backstories, NPC-to-NPC scenes during the day, 25 romance options ([Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/)). That is a scale a solo project cannot match.
- **Spiritfarer:** each spirit was built from research with end-of-life care patients and carers plus the team's own losses; a hug mechanic gave players a physical way to care ([Game Developer](https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-)). Specific, researched people beat large casts.
- **Implication:** with no rigged characters in ASSETS.md, a small cast (I suggest 5 to 8) in which each person has a job in the restoration (ACNH's Nook and his boys had clear roles, the two random villagers did not) is both the realistic and the better design.

### A7. Layering mystery onto cozy play
- **Dredge:** calm, colourful days keep players out longer than they intend; foggy nights make the sea feel closed-in; the scariest creatures appear only as players progress; each biome has its own monster ([Game Developer](https://www.gamedeveloper.com/production/leveraging-the-unseen-to-turn-players-worst-fears-against-them-in-dredge)). Ability unlocks (dynamite) encourage revisiting finished zones.
- **Stardew:** Barone left some secrets undiscovered on purpose and kept ambiguity ([Kotaku](https://kotaku.com/the-past-present-and-future-of-stardew-valley-1766238624)).
- **A Short Hike:** side routes and hidden treasures reward wandering ([80.lv](https://80.lv/articles/gdc-a-short-hike-postmortem)).
- **Caution:** Dredge's mystery is horror-flavoured. We want gentle, so the "dread" tool should become "wonder" (see differentiator 3).

### A8. Environmental storytelling
Unpacking's rules, from its GDC 2022 talk: a trait needs a matching object or it doesn't exist; every item should carry story whether intended or not; leftover objects hint at previous occupants; ambiguity invites the player's own theories; keep the story linear to avoid FOMO ([Game Developer](https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items)). Stardew's opening Joja-office scene tells the protagonist's past through grime, cubicles and a "Terminated" sign ([Glasier](https://media.gdcvault.com/gdc2024/GNR/Papers/brooke+glasier+-+game+narrative+review+2023+-+stardew+valley!.docx.pdf)).

### A9. Common criticisms
| Complaint | Where | Source |
|---|---|---|
| Tool durability, no batch crafting, can't craft from storage, laggy menus | ACNH | [Looper](https://www.looper.com/205372/big-problems-animal-crossing-new-horizons-needs-to-fix) |
| Slow rank, abstract town repair, luck-based mines, bugs (audio, UI, lockups) | Coral Island | [Siliconera](https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/) |
| Repetitive animal chores past two barns; feed sourcing | Mistria | [Punished Backlog](https://punishedbacklog.com/fields-of-mistria-early-access-review/) |
| Low early stamina; rush to bedtime | Stardew | [Kotaku](https://kotaku.com/stardew-valley-beginner-guide-patch-update-cozy-1851688289/2) |
| Hidden quest timers | Dredge | [PC Gamer](https://www.pcgamer.com/au/dredge-dev-says-a-mechanic-that-killed-npcs-without-warning-if-you-let-them-go-hungry-lasted-for-about-3-days-after-the-games-launch-before-they-patched-it-out-because-people-fcking-hated-it/) |
| Empty start, slow unlocks | ACNH | [AV Club](https://www.avclub.com/animal-crossing-new-horizons-deserted-island-is-a) |

### A10. Browser and web 3D evidence (scope and phones)
| Example | What it shows | Source |
|---|---|---|
| **Bravenbloom** (cozy multiplayer garden in the browser) | A one-person R3F plus Next.js game with plant/water/harvest, cottage decorating and fishing. Uses emissive materials and glow sprites instead of per-object dynamic lights, instancing for fences and plants, Blender scripts to generate .glb models. **No phone benchmarks were published.** The author reports most new players harvest once and leave, so the first five minutes are the risk | [three.js forum](https://discourse.threejs.org/t/bravenbloom-a-cozy-multiplayer-garden-game-in-the-browser-react-three-fiber-partykit/94603) |
| **Slow Roads** | Only 52% of players reached above 55 FPS; the game added view-distance and detail settings plus a prompt to the settings menu when FPS stays low. Procedural generation, LoD, and click-to-start splash cut load time (about 3.2 s average environment generation; over 97% loaded under 10 s) | [web.dev](https://web.dev/case-studies/slow-roads) |
| **Night Nabbers** | three.js/WebGL2 stealth game aimed at mid-range phones with a quality ladder, about 6 MB first-play download, and lazy-loaded chunks. No draw-call or poly numbers published | [three.js forum](https://discourse.threejs.org/t/night-nabbers-a-free-3d-raccoon-stealth-heist-game-in-the-browser-three-js-webgl2-runs-on-phones/97257) |
| **Mobile budgets (guideline)** | Under about 100 draw calls and about 100k vertices; use InstancedMesh and merged static geometry; KTX2 for textures (a 200 KB PNG at 2048 px can cost about 21 MiB of VRAM); pixel ratio capped at 2; 512 to 1024 shadow maps; three or fewer dynamic lights | [Utsubo](https://www.utsubo.com/blog/threejs-best-practices-100-tips) |

**What this means for Isla:** our assets (Draco, one small palette atlas per pack, median 160 to 2,600 triangles) are favourable, but a full island of individual prop meshes will blow the 100-draw-call guideline unless props are instanced or merged per chunk. Fake shadows, baked-style lighting and emissive glows are the proven browser answer. A "quality ladder" and a low-FPS prompt are normal practice, not extras. A reachable single-person web scope is a small island with a handful of instanced prop families, not a large open map.

---

## Appendix B — Borrow / Twist / Avoid table

| # | Principle | Game(s) | B/T/A | How WE adapt it (assets and constraints) |
|---|---|---|---|---|
| 1 | One big restoration goal made of small turn-ins, with a visible payoff | Stardew Community Center | **Borrow** | A "Restoration Ledger": themed rooms/projects, each a set of offerings. Payoff is a visible change in the ruined settlement (castle walls + nature plant-ruin overgrowth cleared and rebuilt). |
| 2 | Restoration should be physical, not passive | Coral Island (criticism), Stardew fish tank | **Twist** | Each project shows 3 stages using construction props (planks, bricks, cement bags, ladder, wheelbarrow) before the finished building. Player hauls materials and places them. |
| 3 | Clear "good vs evil" choice (Community Center vs Joja) | Stardew | **Avoid** | Barone himself calls it too black-and-white. No corporate villain; if there is a rival path, make it understandable, not cartoonish. |
| 4 | Pausable, adjustable, forgiving day | Mistria (day-speed setting, stamina perks), Coral Island (slow timer) | **Borrow** | Day-speed slider and pause on menus from day one. Stamina is a soft limit: low stamina slows you, passing out wakes you in bed with no money loss. |
| 5 | Hidden or irreversible consequences | Dredge NPC timers | **Avoid** | No unannounced deadlines. Any time-limited event is shown in the journal in advance. |
| 6 | Wall-clock-gated content | ACNH | **Avoid** | Game time only, never real time. Essential for phones, friends playing at different hours, and later co-op. |
| 7 | Time as the resource and dusk as the tension | Dredge | **Twist** | Daylight still matters, but dusk/night is where the gentle mystery shows up (lantern-lit ruins, fireflies, string lights from the noel pack), not danger or hunger. |
| 8 | Quick, steady early unlocks | Mistria (events, quests), ACNH (counter-example) | **Borrow / Avoid** | A new verb, tool or area every 1 to 2 in-game days in week one; first 30 minutes has a guided restoration beat so the island never feels empty. |
| 9 | Meet-everyone opening | Stardew | **Borrow** | Small cast, introduced by giving each one a restoration job. |
| 10 | Transactional gifting | Stardew (exploitable) | **Twist** | Give each villager 3 to 5 specific loves tied to their story, and use hints (Mistria colour-coded) so gifts are thoughtful, not spammable. |
| 11 | Huge cast | Coral Island (40+) | **Avoid** | 5 to 8 villagers with no rigged character assets yet; depth over breadth (Spiritfarer's researched spirits). |
| 12 | Objects tell the story, ambiguity invited | Unpacking | **Borrow** | Ruin props (urns, chains, chests, torches, banners) placed so past occupants are inferable; every placed object should have a reason. |
| 13 | Side-route rewards and mini-games that break up travel | A Short Hike | **Borrow** | Fortune wheel, dice, lottery cage (casino pack) as festival/side-route games. Hidden spots reward wandering. |
| 14 | Spatial or puzzle-like inventory | Dredge | **Avoid (for now)** | Complexity cost on touch; use simple stacks plus generous storage and crafting from nearby chests (ACNH's lack of this was a top complaint). |
| 15 | Luck-based, no-checkpoint mines | Coral Island | **Avoid** | Any dungeon/cave is hand-authored (medieval-dungeon + noel ice cave), with checkpoints. |
| 16 | Chore multiplication | Mistria animal chores | **Avoid** | Cap farm animal count at the point where chores are still fun; ship automation before the player hits the wall. |
| 17 | Small hand-authored world | A Short Hike, Dredge scope cuts | **Borrow** | One small island, dense and hand-placed, each zone with a purpose, with unique props. |
| 18 | Quality ladder and low-FPS prompt | Slow Roads | **Borrow** | Ship quality settings and an auto-prompt in the first playable. |

---

## Appendix C — Five differentiation opportunities

1. **Restoration you can see being built, in stages.** Others make restoration a progress bar or an automatic repair. Isla shows scaffolds, material piles and half-built walls using the construction pack, and the island map visibly heals. Shareable screenshots, too.
2. **A mystery told by places and objects, with no combat and no failure.** The "gentle" half of "cozy + gentle mystery". The sunk castle ruins, dungeon traps as puzzle mechanisms, and noel ice caves as a frozen grotto let us build a place whose history the player reads (Unpacking's rules), assisted by a journal or photo mode. No hidden timers.
3. **Dusk as wonder, not danger.** Steal Dredge's day/night contrast and invert it: night is when the island reveals its secrets (lights, fireflies, ghost-light in ruins, string lights) and nothing punishes you for being out.
4. **Seasons and tides as story chapters, not just re-skins.** We own a winter pack, and terrain is procedural, so water level and ice can open or close routes (a frozen channel opens the grotto in winter, low tide opens a path). Each season reveals a new part of the mystery. Scope-sensitive; treat as a Phase 4 candidate.
5. **A culturally specific island (owner decision).** The session notes record Sensei's long-standing interest in Filipino narrative games. Spiritfarer's example is that researched, specific characters and rituals are what give cozy games emotional weight. Options include communal-labour restoration (neighbours pitching in on your projects), larong kalye or fiesta mini-games (the fortune wheel and dice already fit), and local folklore as the mystery's vocabulary. This is my proposal, not sourced prior art. Per CLAUDE.md it goes to Sensei as options with a recommendation.

Honourable mention (architecture-driven): **"play in 5 minutes" sessions.** A link-shareable web game that saves anywhere and has day-end summaries short enough for a phone session is a real advantage over PC-first farm sims. Bravenbloom's author notes that most new players harvest once and leave, so the first 5 minutes matter even more on the web.

---

## Appendix D — Competitive feature matrix (condensed)

| Feature | Isla (proposed) | Stardew | Mistria | ACNH | Coral Island | A Short Hike | Dredge |
|---|---|---|---|---|---|---|---|
| Platform | Browser, PC + phone | PC/console/mobile | PC | Switch | PC/console | PC/console | PC/console |
| Main long-term goal | Restore the island (ledger) | Community Center bundles | Town Repair + renown | Island development | Town rank, ocean cleanup | Reach the summit | Uncover mystery |
| Pressure model | Soft, adjustable, no hidden timers | Day clock + energy | Adjustable day speed, perks | Real-time clock | Optional slow timer | None | Daylight + night risk |
| Mystery layer | Place-based, gentle | Light secrets | Light | Minimal | Light (lake goddess) | Light | Strong (horror-leaning) |
| Cast size | 5 to 8 | ~30 | Large | Random villagers | 40+ | Small | Small |
| Combat | None planned | Mines/combat | Mines/combat | None | Mines | None | Light |

---

## Appendix E — Table stakes vs differentiators
- **Table stakes (users expect it):** daily loop with tools, seasons, gifting and hearts, festivals, fishing, a museum-like collection goal, day-speed or pause options (Mistria and Coral Island now have it), and save anywhere.
- **Differentiating for Isla:** physical staged restoration, place-based gentle mystery, dusk-as-wonder, tide/season route changes, culturally specific identity, instant-play on a phone link.

---

## Appendix F — Limits of this research
- No Fields of Mistria developer devlog or GDC talk was found; Mistria evidence is from reviews and a 1.0 news piece. Two Mistria sources (Gardiner Bryant, Punished Backlog) are individual reviewers.
- The Coral Island criticisms come from one reviewer on PS5. Some bugs were said to be console-only.
- The A Short Hike GDC talk video was not watched. I only have the 80.lv blurb and the PlayStation Blog piece, which did not cover stamina design or quest structure, so I make no claim about those.
- Spiritfarer's article did not cover its management loop or scope control, so I draw only tone and relationship lessons from it.
- Day-length numbers for Stardew were not retrieved; I give no figure.
- Bravenbloom and Night Nabbers published no phone benchmarks. The only quantified browser performance data I found is Slow Roads (desktop and mixed devices, 52% above 55 FPS) and the Utsubo guideline budgets. Real phone numbers for our assets require a prototype test in Phase 2.
- Not researched: Sun Haven, Ooblets, Lake.

## Appendix G — Source list (all fetched or surfaced in this session)
- Stardew energy facts: https://stardewvalleywiki.com/Energy
- Stardew Community Center: https://stardewvalleywiki.com/Community_Center
- Stardew narrative review (GDC Narrative Review 2023, Glasier): https://media.gdcvault.com/gdc2024/GNR/Papers/brooke+glasier+-+game+narrative+review+2023+-+stardew+valley!.docx.pdf
- Barone interview (Kotaku): https://kotaku.com/the-past-present-and-future-of-stardew-valley-1766238624
- Barone on Joja nuance (GamesRadar): https://www.gamesradar.com/games/simulation/if-i-made-stardew-valley-again-i-would-try-to-be-a-little-more-nuanced-eric-barone-says-the-community-center-versus-jojamart-battle-was-too-black-and-white
- Stardew early game not cozy (Kotaku): https://kotaku.com/stardew-valley-beginner-guide-patch-update-cozy-1851688289/2
- Mistria review (Gardiner Bryant): https://gardinerbryant.com/is-early-access-usually-this-good-my-thoughts-on-fields-of-mistria.md
- Mistria review (Punished Backlog): https://punishedbacklog.com/fields-of-mistria-early-access-review/
- Mistria 1.0 (GamesRadar): https://www.gamesradar.com/games/simulation/beloved-anime-inspired-life-sim-fields-of-mistria-adds-marriage-kids-and-cloud-shadows-in-long-awaited-1-0-update-after-2-years-in-early-access/
- ACNH criticisms (Looper): https://www.looper.com/205372/big-problems-animal-crossing-new-horizons-needs-to-fix
- ACNH empty island (AV Club): https://www.avclub.com/animal-crossing-new-horizons-deserted-island-is-a
- Coral Island review (Siliconera): https://www.siliconera.com/review-coral-island-is-a-great-destination-with-a-bug-problem/
- A Short Hike (80.lv GDC blurb): https://80.lv/articles/gdc-a-short-hike-postmortem
- A Short Hike (PlayStation Blog): https://blog.playstation.com/2021/08/05/crafting-a-tiny-open-world-a-look-behind-the-scenes-at-the-creation-of-a-short-hike/
- Dredge (Game Developer, making of): https://www.gamedeveloper.com/design/trawling-in-the-deep-how-black-salt-games-made-spooky-fishing-rpg-i-dredge-i-
- Dredge (Game Developer, the unseen): https://www.gamedeveloper.com/production/leveraging-the-unseen-to-turn-players-worst-fears-against-them-in-dredge
- Dredge hidden timer (PC Gamer): https://www.pcgamer.com/au/dredge-dev-says-a-mechanic-that-killed-npcs-without-warning-if-you-let-them-go-hungry-lasted-for-about-3-days-after-the-games-launch-before-they-patched-it-out-because-people-fcking-hated-it/
- Unpacking (GDC 2022, Game Developer): https://www.gamedeveloper.com/gdc2022/gdc-2022-unpacking-a-narrative-through-1-000-household-items
- Spiritfarer (Game Developer): https://gamedeveloper.com/design/inside-the-thoughtful-design-of-thunder-lotus-i-spiritfarer-i-
- Bravenbloom (three.js forum): https://discourse.threejs.org/t/bravenbloom-a-cozy-multiplayer-garden-game-in-the-browser-react-three-fiber-partykit/94603
- Night Nabbers (three.js forum): https://discourse.threejs.org/t/night-nabbers-a-free-3d-raccoon-stealth-heist-game-in-the-browser-three-js-webgl2-runs-on-phones/97257
- Slow Roads (web.dev): https://web.dev/case-studies/slow-roads
- three.js performance tips (Utsubo): https://www.utsubo.com/blog/threejs-best-practices-100-tips
