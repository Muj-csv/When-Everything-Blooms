# GAME_DESIGN.md: When Everything Blooms (codename Isla)

Owner: Advocate (Game Designer + UI/UX). Status: **Phase 1, rewritten for Sensei's final direction** (`docs/brief/03-final-creative-direction.md`). Binding: `CLAUDE.md`, `rulings-v2.md` (V-01…V-11).
This file owns **systems, rules, numbers, UI and the first-30-minutes script**. Names, lore, places, inhabitants, creatures, festivals and memory objects live in `docs/design/WORLD.md`; region IDs here are the V-07 placeholders (`hub`, `spring`, `summer-coast`, `autumn`, `winter`, `observatory`, `sanctuary`).
All numbers are **tuning values in data tables**, not constants. Crop stage counts live **only here** (§6); ART_DIRECTION and ROADMAP reference them.

## 1. Vision, pillars and design tests

An ordinary newcomer arrives on an island whose seasons have stopped. Each region is held in one moment of the year. By tending, mending and befriending, the player lets the year grow back, one season at a time, and learns, without being told, what "blooming" really means. Players find it for its beauty, stay for its world, remember it for how it made them feel.

**Pillars**
1. **Bring it back by hand.** Restoration is physical and visible: materials go in, the world changes on screen. Nothing fixes itself.
2. **Every place remembers.** Restorations and discoveries give short memories. The story is told by places and objects, never by text walls.
3. **Calm days, curious nights.** No pressure, no failure. Daylight is for tending; dusk and night are for wonder.
4. **Weather you can carry.** The signature verb: bottle a little of a held season and use it somewhere else (§5).
5. **Point at the thing.** One input model on phone and PC: point at what you care about, the character does the sensible thing.
6. **A good ten minutes.** Every session can end at a satisfying point. Close the tab, lose nothing.

**Anti-pillars: the game never has** combat or health; crop death; fail states (failed quests, timers, lost items, coin penalties, fainting); hidden timers or missable-forever content; real-clock gating (device date, daily login, FOMO, growth while closed); coins buying restoration, friendship, memories or festival access; monetisation that touches play; reflex-gated progress; blocking tutorials; auto-actions that destroy player work (auto-tool never touches a planted tile, placed object or restored structure). Romance is out of scope (S).

**Design tests** (Sensei: "Farming teaches players to nurture. Restoration teaches them to heal. Relationships teach them to care. The narrative teaches them to embrace change."). Every system proposal names the test it serves and must pass T0 plus its own line; a system that serves no test is cut.

| Test | Owner system | Passes if… | Fails if… |
|---|---|---|---|
| T0 Respect | all | It respects time, rewards curiosity, makes experiments cheap and reversible, adds no pressure. | It needs a wiki, punishes absence, or hides a deadline. |
| T1 Nurture | farming, jars, creatures | Attention and patience are rewarded; neglect only **pauses** things. | Optimal play becomes a spreadsheet, or anything withers. |
| T2 Heal | restoration, memories | The change is visible, permanent, made by the player's effort, and gives a memory. | It is bought, automatic, or invisible. |
| T3 Care | friendship, festivals | Progress means **knowing** someone and showing up; their life goes on without you. | Friendship is bought with gifts, decays, or NPCs only serve the player. |
| T4 Change | seasons, narrative | Something changes for good, and the game honours what came before. | Change reads as loss or failure, or nothing ever really changes. |
| T5 Bloom | all | It adds to a larger sense of growth and discovery (Sensei §18). | It is a side activity that leads nowhere. |

## 2. Core loop at three timescales

| Timescale | Loop | Purpose |
|---|---|---|
| Moment (seconds) | **Point → Act → Feel → Collect** | Every action gives readable feedback in ≤ 2 s. |
| Day (10 real min) | **Wake → Tend → Venture → Return → Rest** | Something changed overnight; something waits for tomorrow. |
| Long-term (days → the year) | **Notice → Explore → Gather → Farm & Craft → Restore → Remember → Unlock** (S: preserved) | The island comes back; the year grows back. |

**Moment rules:** the target highlights before anything happens; the character walks there, picks the right tool, plays one beat (thunk, leaf burst, soil darkens); drops arc into the player; a "+3 Wood" pill shows. Holding repeats. Nothing needs timing.
**Day beats:** *Wake* (wake card names one overnight change) · *Tend* (2–3 min) · *Venture* (gather, explore, fill a jar) · *Return* (deliver to the ledger, sell surplus, visit someone) · *Rest* (sleep any time; sleep card shows Today / Tomorrow).

```mermaid
flowchart LR
    N["Notice<br/>a ghost outline, a held-season edge, a glint"] --> E["Explore<br/>find the way"]
    E --> G["Gather<br/>materials, forage, weather in a jar"]
    G --> F["Farm & Craft<br/>crops and made things"]
    F --> R["Restore<br/>deliver; the place changes"]
    R --> M["Remember<br/>a memory: the mystery advances"]
    M --> U["Unlock<br/>path, seed, jar, inhabitant, a season"]
    U --> N
    D(("Daily: crops grow overnight")) -. feeds .-> F
    P(("People: routines, moments")) -. asks for .-> R
```
**Notice** starts the loop (a newcomer needs a visible thing to wonder about); **Remember** lands the mystery at the moment of greatest satisfaction; the biggest **Unlock** is a season returning to the year (§4).

## 3. Day structure and time rules

| Rule | Value / behaviour |
|---|---|
| Day span | 06:00 → 02:00 game time (20 game hours). |
| Day length | `dayLengthRealMinutes = 10` (S) → **30 real s per game hour** (1 game min = 0.5 s). Tuned from playtest bedtime logs. |
| Pace setting | **Normal** 10 min · **Relaxed** 15 min (0.3.1) · **Timeless** later: the clock moves only when you sleep or choose "Wait until evening" at a bench, so night content stays reachable (D-022). |
| Day 1 | Starts at **15:00**: arrival, planting, dusk discovery and sleep fit in ~5 real minutes (§14). |
| Clock pauses | Any sheet, card, dialogue or menu; title; hidden tab or locked phone. Runs indoors. |
| Sleep | Bed, any time. "Sleep until morning?" sheet with a Tomorrow preview; before 18:00 adds "It's still early." |
| 00:00 / 02:00 | Soft nudge (world dims, one line, footprints home) / the character dozes off and wakes at home at 06:00. **No penalty.** |
| Overnight tick | Crops advance (§6), jar effects end at dawn, Rebuild stages advance, sell box pays, soil dries, fill spots refill. All shown on the wake card. |
| Wall clock | Never read. Nothing happens while the game is closed. |

**Cozy rules.** No stamina in 0.3 (S); time of day is the only budget; revisit only if playtests show a real balance problem, and try day length or content first. Crops pause, never die. Partial deliveries kept forever; drops never despawn; nothing expires. **Saving (V-10):** canonical save on sleep, on restoration completed and on area change; snapshot on `visibilitychange`/`pagehide`. Resume returns you mid-day. A small leaf icon shows saving, never a modal.

## 4. Seasons: "the year grows back" (V-02)

**Rules as designed** (the doc is written to V-02):

| Rule | Value / behaviour |
|---|---|
| Where time moves | Only the `hub` (farm + settlement) has a calendar. Held regions keep their own frozen hour of light ("held light", ART_DIRECTION.md) and their season never changes; night-only rules (Moonbean, dewlings) apply in the hub only. |
| Starting year | One season: **the Lean Spring** (season id `leanSpring`), a 7-day loop (`seasonLengthDays = 7`, tune 7–10). After day 7 the wake card says "The Lean Spring again." The repeat is itself a quiet clue. Total days on the island still count up in the Journal, so progress never looks reset. |
| Releasing a season | Restoring a held region's **ancient landmark** (a large Rebuild, §7) releases its season. Release 1 (`spring`) turns the Lean Spring (`leanSpring`) into full spring (`spring`); releases 2–4 (`summer-coast`, `autumn`, `winter`) each add a season. The calendar grows 1 → 2 → 3 → 4 seasons. |
| Calendar order | Seasons always run in natural order. **Recommended release order follows the calendar** (spring, summer, autumn, winter), so the year grows like a year; WORLD.md owns the final region order. |
| What a release changes | (1) the hub calendar gains the season from the next season change; (2) the region starts cycling with the hub calendar; (3) that season's familiar crops reach the seed stall; (4) its festival unlocks (§9); (5) inhabitants' routines and lines gain a seasonal variant; (6) a Year petal fills in the Journal; (7) a release Memory. |
| Held regions | Always in their season, visitable once their gate opens (WORLD.md): explore, gather, find memories, fill jars. No farming outside the hub in v1. |
| After release | The region cycles, but each keeps a **fill spot** that holds a little of its old weather, so jars never stop working (T4: honour what came before). |
| Farm in an unreleased season | Impossible: the hub never enters an unreleased season, and its seeds are not sold. When the calendar moves on, out-of-season familiar crops go **dormant** (pause, curled leaves, "Resting until spring"), never die, and resume when their season returns. |
| Magical crops | Ignore the calendar; they follow conditions (§6). They carry farming through the single-season opening. |
| Jars vs seasons | Jars change **conditions** on a few tiles, never the season. You cannot grow a summer crop in spring with a jar. |
| 0.3 | The Lean Spring only; no season change (V-04: seasons cycling is a Won't). Data is season-aware from day one. |

**Honest evaluation.** Strengths: progress is legible on the calendar itself; it ties to the narrative seed (letting a loved moment end); it gives early builds only one hub season to make. Risks:
1. **Art load is bigger, not smaller, late in the game.** A released region that cycles needs four looks; 6 regions × 4 seasons = 24 looks. Mitigation: a season is a **layer** (IslaMaterial grade + foliage tint + ground cover + 3–5 swap props), never a re-authored map.
2. **Identity loss.** The everlasting autumn wood is only autumnal a quarter of the time after release. On theme, but some players will feel it as loss (T4 risk). Keep releases joyful: the region gains life (creatures, inhabitants, new paths), and its fill spot keeps the old weather.
3. **Opening monotony.** One 7-day loop can feel like a time loop. The first release should land within about 2–3 hub loops; magical crops and jars carry the variety until then.
4. **Winter last** gives the classic "dead farm season" at the end. Winter needs its own magical crops (frost-loving) and winter-only activities.

**Alternative for Sensei, "anchored regions" (cheaper, same hub rules).** The hub calendar grows exactly as above, but released regions **do not fully cycle**: they keep their home season as their base look and take only a 30–40 % tint of the hub's season, plus seasonal creatures and weather events. Cost: one look per region plus a grade. Loss: a weaker "let it go" payoff. Recommendation: build to V-02; decide at the first release build whether region cycling is affordable, with anchored regions as the fallback.

## 5. Weather jars (V-03): the signature mechanic

A jar bottles a small, local, temporary piece of a region's held weather and lets it out somewhere else.

| Aspect | Rule |
|---|---|
| Getting jars | Jars are key items, never bought. The first sits on the cottage shelf (0.3: one jar; see WORLD.md for the object's story). More come only from restoration unlocks. **Max 3 jars** in the whole game. |
| Filling | Stand at a **fill spot** (one or more per held region, kept after release; in 0.3 the icicle cluster at the rime-line) with an empty jar: Act → 1.5 s fill, the jar changes look. A fill spot gives **one fill per jar per day**; it visibly dims when used and brightens at dawn (readable, not hidden). |
| Carrying | Empty jars sit in the Bag's key-item strip (no slot cost). A filled jar is a **hotbar choice** (1 slot); same-weather jars stack in one slot (×2). A filled jar keeps its weather indefinitely: no decay. No HUD meter; jar icons differ by **shape and glyph** (snowflake, droplet, sun-ray, swirl), not only colour. |
| Using | Select the jar, point at a tile: a dashed **footprint preview** (3×3) shows exactly what will change before you commit. Act = uncork (1 s release beat). The jar returns empty. |
| Duration | Until the next **dawn**, so it lasts through the overnight tick (crops feel it). |
| Area | 3×3 tiles; one late unlock widens a jar to 5×5 (V-03 range). No global weather control. |
| Stacking | One weather per tile. Same weather again on a tile: no extra effect, label "Already frost-touched". A different weather on overlapping tiles replaces the older one on those tiles only. No combinations in v1. Max active effects = jars owned (≤3), which also caps particles. |
| Feedback | Uncork: per-tile tint + one small emitter (V-03 render rule, ≤1 draw per effect inside the ≤6-draw ambient bucket; no full-screen effect on phones). Tile label: "Frost-touched until dawn". Wake card names what it helped. Reduced motion: no particles, a static tile pattern. |
| Can't fail | Wrong place, wrong crop: nothing bad happens, the label explains ("Turnips don't mind frost"), the jar is spent and refills tomorrow. |
| Cadence | **One new jar type per build after 0.3**, each adding ONE system connection (V-03). |

**Jar types across the game** (working names; WORLD.md may rename; one primary system each):

| # | Jar (working name) | Filled in | Primary system | Effect |
|---|---|---|---|---|
| 1 | **Jar of Rime** (a stilling of rime) | `winter` | Farming | Frost-touched soil: frost-loving crops (Moonbean) grow faster. Later: freezes a still-water tile to walk on (puzzle). |
| 2 | First Rain | `spring` | Farming | Waters 3×3 until dawn; a rain-loving creature comes out there (see WORLD.md). Lands with or after the `spring` release; before it Hushmeadow gives no rain stilling. |
| 3 | Warm Haze | `summer-coast` | Exploration | Dries a flooded or muddy path section for the day, opening a shortcut or a hidden spot. |
| 4 | Shore Wind | `summer-coast` | Puzzles | Turns vanes and chimes, lifts leaf or sand drifts off buried objects (memory finds). |
| 5 | Autumn Mist | `autumn` | Creatures | Calls a shy creature to the area; mist also shows old footprints that lead to a secret. |
| 6 | Clear Night | `observatory` | Farming + exploration | Bottled open sky: covered tiles count as "under open sky" (Moonbean under a roof); shows star-lines for observatory puzzles. |
| 7 | Stillness | `sanctuary` | Narrative only | Not a tool. A jar that holds one moment; the story asks when to open it (World Designer's call). |

**0.3 jar: Jar of Rime, ONE effect (frost-touched soil 3×3 until dawn). Should; cut first (D-020).** It is safe in the cut order: the jar is cut before the second crop, so it never ships without Moonbean. It needs the 0.3 visible held edge to be `winter` (WORLD.md / Chief Architect to confirm); if the edge is another region, the jar is cut, not redesigned. T1: it rewards noticing the frost rim and experimenting; T0: the footprint preview makes the result predictable.

## 6. Farming and crops

**Tile states:** ground → tilled dry → tilled wet → planted (stage n, dry/wet) → ripe → harvested (tilled dry). Tilled soil never reverts or grows weeds; no quality tiers, fertiliser or sprinklers in v1. Extra tile tags: `frost-touched` (natural frost rim beside a `winter` edge, or a Jar of Rime), `covered` (under a canopy, roof or awning; in later builds also rainy/cloudy nights).
**Growth tick (overnight):** each crop checks its own rule (`advanceWhen`, `bonusWhen` in `CropDef`; ARCHITECTURE adds the fields). Failing the rule = **paused**, never lost.

| | **Turnip** (Must) | **Moonbean** (Should) |
|---|---|---|
| Role | Familiar starter: teaches the loop | First magical crop: teaches "this island is different" |
| Season | Spring (also autumn, later) | Any: condition-driven |
| Visual stages (art kit subset) | 0 seed mound · 1 sprout · 2 ripe (3 meshes) | 0 seed mound · 1 sprout · 2 vine · 3 ripe (4 meshes) |
| Advance rule | +1 stage per night **if watered that day** | +1 stage per night **under open sky**; no watering needed |
| Bonus | none (frost has no effect: "Turnips don't mind frost") | On **frost-touched** soil: +2 stages that night |
| Nights to ripe | **2 watered nights** | **3 open-sky nights**; 2 if frost-touched on the first night (or every night on the natural rim) |
| Paused cue | slight droop, label "Thirsty: waiting for water" | closed bud, label "Can't see the sky" |
| Seed source / price | Seed stall, **10** coins (starting coins 50) | 4 seeds from the first Repair's unlock (0.3); later the stall at 25 |
| Sell value (relative) | **25** = 2.5× seed (base unit) | **≈ 3 Turnips (75)**; later also a restoration input |
| Non-colour cues | mound with dimple → two round leaves → tall leaf fan + bulb shoulder above the soil line, slow bob | mound with a crescent mark → one curled tendril → vine twined on a short stake, pods closed → pods split open with a soft pulse |
| Auto-tool | ground + seeds → till & plant; dry → water; ripe → harvest; wet → "1 night left" | ground + seeds → till & plant; planted → "Waiting for night sky" (no water verb); ripe → harvest |

**Readable without colour:** dry soil = cracked-line texture, matte; wet = smooth + sheen + droplet glints; frost-touched = crystal hatch on tile edges + rime sparkle; covered (shown only while Moonbean seeds are held) = dashed roof glyph on the tile. Ripe = tallest silhouette + slow sparkle + bob (reduced motion: static tick glyph). Labels say the rule **before** planting: holding Moonbean seeds over a covered tile reads "Covered: Moonbeans need open sky".

**Rules for future magical crops**
1. **One condition each**, readable from the world (sky, frost, mist, tide, sound, a creature nearby) and stated by the highlight label at planting time.
2. **The baseline grows on ordinary farm tiles** with no jar: conditions speed it up, change its yield or give a variant; they never gate the crop entirely.
3. Never harmed by any condition; the worst case is a pause.
4. Season-agnostic (familiar crops follow released seasons; magical crops follow conditions).
5. A purpose beyond selling: a restoration input, creature food, a festival offering or a jar interaction (T5).
6. 2–4 stage advances, ≤4 meshes from the crop kit, a silhouette or motion cue unique among crops.
7. Stays inside ART's per-stage triangle and instancing budget.

## 7. The restoration ledger

The ledger is the island's to-do list, shown **in the world first** (ghost outlines, material piles, scaffolds) and in the Journal second.

| Stage | World look | Player sees |
|---|---|---|
| 1. Overgrown | Ruin, weeds, broken pieces; a faint ghost outline of what stood there | Tap → ledger card with icons and fill |
| 2. Scaffold (**Rebuilds only**, 1–3 sub-stages) | Scaffolding, plank piles, tarps | Each delivered stage completes **overnight**; wake card names it |
| 3. Restored | 4–6 s transformation (dust → settle → shimmer), skippable after 1 s | Remember card, then Unlock |
| 4. Lived-in | Days later: light in a window, a creature, an inhabitant's routine stop | Ambient payoff; no action needed |

**Types:** **Repair** = one delivery, **completes instantly** with the transformation moment; no scaffold (V-10, overrides WORLD's scaffold for the first Repair). **Rebuild** = 2–4 staged deliveries with overnight progress. **Landmark** = the big Rebuild in a held region that releases its season (§4). Who works overnight on Rebuilds is WORLD.md's call. Keep 2–3 projects open at once so the player chooses.
**Inputs:** gathered, grown, found or crafted materials (Phase 3), occasionally a jar effect ("thaw the frozen gate with warm haze"). **Restoration never costs coins, and restoration inputs are never sold in shops** (closes the WORLD shop-item contradiction).
**Ledger card:** ghost image of the restored state, material icons with have/need fill, Deliver all / Deliver chosen, stage dots. Tapping a material icon highlights where to find it nearby. Partial deliveries are kept.
**Payoff:** one transformation + one Remember card (≤ 3 lines over a renderer still, replayable from the Journal; it should point at objects already in the world) + one Unlock (path, seed, jar, inhabitant returning, comfort, ambient change, or a season). Tests: T2, T4.

## 8. Friendship (no romance)

Depth over count: 4–6 core inhabitants for 1.0, introduced one at a time (V-05). Who they are: WORLD.md.

| Aspect | Rule |
|---|---|
| Shown as | A **five-petal bloom** per person in the Journal (no numbers, no hearts). Behind it, points in data. |
| Grows by | Showing up: the first chat each day (small); helping their **personal project**, which is a ledger entry about something they care about, not a fetch quest (large); a liked gift (medium, once per day); being with them at a festival or Moment. |
| Gifts | Optional. Each person has a few **loves**, hinted in their own words and recorded in the Journal once heard. Disliked gifts get an honest, kind reaction and **never** cost friendship. Gifts alone cannot fill the last two petals (no buying friendship, T3). |
| Never | Decay, jealousy, negative points, timed requests, a "best friend" ranking. |
| Routines | 3–4 anchor places per day, at least one not their workplace; seasonal and arc variants. The Journal's People page fills in **as you observe** ("Mornings: by the well"); no hidden timetable to look up. |
| Moments (heart-event equivalent) | One per petal. An inhabitant **invites** you ("Come by the old pier some evening"). The invitation sits in the Journal and **waits** until you go; no expiry. Each Moment becomes a Memory. Petals 4–5 also need island progress (a restoration or a released season), so arcs pace with the year, not with gift grinding. |
| Not only for the player | They talk to each other (ambient two-person exchanges), visit restored places, react to each restoration and season (one line per person per milestone), and change routines as their arc moves. Shops have an **honesty box** when the keeper is away: the stall is never "closed", and the keeper has a life beyond the counter. |
| Knowing them | Learned facts (loves, worries, routines, history) are listed on their page. Knowledge is the visible progress (T3). |

Writing budget per person (solo scope): ~30 rotating daily lines, 5 Moments, ~8 milestone reactions, 1 personal project chain. Not in 0.3 (V-04: talking villagers are Won't).

## 9. Festivals as milestones

| Rule | Behaviour |
|---|---|
| Unlock | Each festival is bound to one season and unlocks when that season is released (V-06). Non-season festivals (if WORLD.md adds them for `observatory`/`sanctuary`) unlock by landmark. WORLD.md maps Sensei's seeds to seasons. |
| First time | A **milestone celebration**: inhabitants invite you after the release, and it **starts the first evening you arrive at the venue**. It cannot be missed. |
| After that | Yearly on a fixed day of its season, marked on the calendar 2 days ahead. Optional; skipping costs nothing; it returns next year. |
| Shape | Gathering (each present inhabitant has one festival line) → one **participation** activity (no scores, nothing to lose) → a shared Moment → Memory + keepsake. The clock pauses during the activity; afterwards you walk home and sleep. |
| Keepsakes | Never "this year only": anything missed is offered again next year. |
| Cost guard | A festival = one scene dressing + one activity + lines; reuse prop packs (V-09). Tests: T3, T4, T5. |

## 10. Economy and how progress is measured

- One currency. Earned through the sell box (pays overnight, shown on the wake card); the seed stall also buys produce directly at the counter (a counter sale, paid on the spot). Spent on seeds, later comforts and decoration. **Coins appear only in the Bag, shop and sell-box sheets, never on the HUD** (S).
- Coins never buy restoration, inputs to restoration, jars, friendship, memories or festival access. A player who never sells can still restore everything; a player who only farms is never stuck.
- Raw materials sell cheaply (wood 2, stone 3) so selling them is possible but rarely wise.
- **Progress lives in the Journal**, and the title screen's save summary uses it (not coins):

| Measure | Where | Example |
|---|---|---|
| The Year | Journal cover: 4 petals fill as seasons return | "1 of 4 seasons" |
| Restoration ledger | Journal → Island | "3 places restored in the spring meadow" |
| Memories | Journal → Memories | restoration, discovery, Moment and festival memories, replayable |
| Friendships | Journal → People | bloom petals + things you know about each person |
| Discoveries | Journal → Discoveries | crops grown, creatures met, keepsakes found, firsts ("First harvest") |

## 11. Input: "point at the thing"

Gameplay systems receive **intents** only: `Move(dest|dir)`, `Target(entity|tile)`, `Act(target)`, `Repeat`, `Inspect(target)`, `SelectSlot(n)`, `Zoom(step)`, `Menu(id)`, `Back` (Architect owns the layer). The target decides the verb; the held item matters only when valid on the target. The hotbar holds **choices (seeds, filled jars, items), never tools**.

| Intent | Mouse + keyboard | Touch |
|---|---|---|
| Move | WASD / arrows (screen-relative) or click ground (A* path) | Tap ground (ripple marker); press-and-drag = follow finger; optional virtual stick |
| Target | Hover; with keys, nearest valid thing in the facing arc within 1.5 m | Touch-down highlights |
| Act | Click target · E / Space on auto-target | Release on the same target (moved < 10 px) · Action button |
| Repeat | Hold click / hold E | Hold on target (toggle in settings, 0.3.1) |
| Inspect (0.3.1) | Right-click · F | Long-press 500 ms |
| Hotbar · Zoom | 1–8, wheel · + / −, Ctrl + wheel (3 snapped steps) | Tap slot, swipe strip · pinch |
| Menu / back | Esc, I, J, M | Menu button; Back; tap outside |

**Unkeep** (WORLD.md) is not Repeat: it is a distinct gesture, a hold on a key-item target only, with a progress ring. **Highlight before commit** (hover on PC; touch-down on phones, commit on release); S3 tests it on friends' phones, fallback = virtual stick + facing-tile action. **Camera:** perspective diorama (V-08), fixed angle, no rotation in v1, 3 snapped zoom steps, default ≈ 10–12 tiles across the narrow axis, soft follow. Occlusion per ARCH/ART; the target ring is always on top (D-021). Jar footprint previews use the same always-on-top ring style. Last-used input wins for glyphs.

## 12. HUD and screen inventory

| HUD element | Position | Shown | 0.3 |
|---|---|---|---|
| Clock pill ("The Lean Spring · Day 2 · 14:20", sun/moon arc) | top-left | always | yes |
| Save leaf | beside clock | while saving or on failure | yes |
| Menu button (48 px) | top-right | always | yes |
| Hotbar (seeds / filled jars / items) | bottom-centre; PC auto-hides after 6 s idle | always | yes |
| Action button (64 px) | bottom-right, touch only | target in range | yes |
| Pickup pills (stack of 3) | bottom-left | transient, `aria-live` | yes |
| World verb label / footprint preview | above / on target | on highlight | yes |
| **Never on HUD** | coins, quest tracker, minimap, energy bar, friendship meters | | |

**Screens:** Loading (island silhouette progress) · Title (Begin / Continue with the Journal summary; "What's new" line) · Name sheet · Menu hub (Bag · Journal · Settings; Map later) · Journal (Island, Memories, Discoveries in 0.3; People later) · Ledger card · Seed stall · Sell box · Sleep sheet → Wake card · Remember / Memory card · Settings (text size, reduced motion, controls, graphics override, audio volume when SFX land: Should) · **Credits** (V-09 attributions) · Bug-report button + build stamp · System cards (no WebGL, slow load, storage blocked, save failed). Later: dialogue box, workbench, map, decoration mode.
**Low FPS:** the quality tier **drops automatically** on sustained low frame rate (D-022, V-10 numbers); no prompt, no toast. Settings → Graphics shows "Auto (lowered for smoothness)" and allows an override.
**Sheet rule:** one primary action (filled), one ghost secondary; Esc / Back / tap-outside closes; opening any sheet pauses the clock and dims, but keeps, the scene.

## 13. Accessibility baseline

| Item | Rule | 0.3 |
|---|---|---|
| Text size | 100 / 125 / 150 / 175 %; body ≥ 16 CSS px on phone; all UI in the DOM overlay | Must |
| Reduced motion | `prefers-reduced-motion` + toggle: no shake, flashes, bobbing, jar particles; transformation becomes a crossfade | Must |
| Contrast | text on plates ≥ 4.5:1, UI ≥ 3:1; never text straight on the 3D scene | yes |
| Colour-blind | every crop, soil, jar and friendship state has a shape, texture, glyph or motion cue (§5, §6) | yes |
| Touch / motor | targets ≥ 48 px (44 absolute minimum); no multi-touch needed; hold → toggle | yes / toggle 0.3.1 |
| Keyboard | whole game keyboard-only; visible focus rings; Esc closes top sheet | yes |
| Screen readers | real DOM sheets with roles (`dialog`, `tablist`), labelled icon buttons, `aria-live` toasts | yes |
| Time | clock pauses in all menus; nothing fails from lateness; Relaxed / Timeless pace | pause yes; pace 0.3.1+ |
| Audio / photosensitivity | every sound has a visual cue, captions for mystery sounds; no full-screen flashes | when audio lands / yes |

## 14. First 30 minutes: build 0.3 (V-04 priority order)

Persona: a friend opens the link on a mid-range phone at night, ~10–15 minutes of attention, no farming-sim experience. Secondary: a PC veteran who skips text and uses WASD. Places, the Repair, the discovery object and the held edge come from WORLD.md.
**Clock maths:** 30 real s = 1 game hour while unpaused; **(P)** = clock paused (cards, sheets). Average player; the last ~7 minutes are buffer for slow readers and wanderers.

| Real time | Game time | Beat (priority served) | Feeling |
|---|---|---|---|
| 0:00–0:20 (P) | — | Load (≤ 5 s target, 10 s cap) → Title: **Begin** only → Name sheet, one pre-filled field | curious |
| 0:20–0:35 (P) | — | Arrival card: 2 lines, one strange detail, skippable | intrigued |
| 0:35 | D1 15:00 | Clock starts in golden light. Glowing footprints to the home; the **held-region edge** is in view across the farm (1, Notice) | oriented |
| 1:05 | 16:00 | Overgrowth at the door: tap, pulled by hand, +Fibre. Chest by the door: tools granted silently, 9 Turnip seeds on the hotbar (2) | competent |
| 1:30–2:15 | 16:50 → 18:20 | 3×3 plot: tap = till + plant, tap = water; hold-to-repeat hint on tile 2 (3) | capable |
| 2:35–2:50 (P) | 19:00 | Dusk; a ghost outline glows within sight: the first Repair. Tap → ledger card (4) | purpose |
| 3:20–3:45 (P) | 20:00 | A glint at the held edge, visible only at dusk. Tap → the **discovery object** goes into the Bag as a keepsake + a Memory card (5). Curiosity beat inside 5 min | wonder |
| 3:45–5:15 | 20:00 → 23:00 | Gather a little near home; partial delivery optional; lanterns light | flow |
| 5:15–5:30 (P) | 23:00 | Bed → Sleep sheet: "Today: planted 9 Turnips. Tomorrow: sprouts." **Canonical save** (7). (Staying up: nudge at 5:45, doze at 6:45, no penalty) | warm closure |
| 5:30–5:40 (P) | D2 06:00 | Wake card: "Your Turnips sprouted." Soil dry again | anticipation |
| 5:40–6:00 | 06:00 → 06:40 | Water 9 tiles | routine |
| 6:00–9:00 | 06:40 → 12:40 | Gather the rest (~8 wood + 4 stone, all within sight; costs tuned to ~3 min) | flow |
| 9:00–9:40 (P) | 12:40 | Deliver → **instant Repair** + 4–6 s transformation → **Remember card**, which gives the Day 1 keepsake a second meaning. **Canonical save** (4) | delight |
| 9:40–10:10 | 12:40 → 13:40 | Unlock: 4 Moonbean seeds inside the restored place + a path marked. The seed label teaches the rule ("Grows on nights under open sky. Frost helps.") (3, Should) | intrigued |
| 10:10–10:25 | 13:40 → 14:10 | **Jar (Should):** an empty jar waits on the cottage shelf; take it, fill it at the icicle cluster on the rime-line (1.5 s) (6) | curious |
| 10:25–11:15 | 14:10 → 15:50 | Walk back, preview the 3×3 footprint, uncork: frost spreads; plant 4 Moonbeans in it. **No-jar build:** plant 2 on the natural frost rim and 2 anywhere open | experimenting |
| 11:15–14:15 | 15:50 → 21:50 | Free time: follow the marked path to its end (a view into the held region, "more next build"), forage, drop spares in the sell box | calm |
| 14:15–14:30 (P) | 21:50 | Sleep sheet: "Today: restored a place. Tomorrow: Turnips ready." Save | content |
| 14:30–14:40 (P) | D3 06:00 | Wake card: "Turnips are ready. Frost settled on your Moonbeans. The sell box paid 6." | anticipation |
| 14:40–15:00 | 06:00 → 06:40 | **First Harvest:** 9 Turnips pop in arcs (hold-to-repeat) (3) | pride |
| 15:00–15:30 | 06:40 → 07:40 | Walk to the stall | |
| 15:30–16:00 (P) | 07:40 | Sell sheet, then seed stall: sell 6 (150), buy 9 seeds (90) | ownership |
| 16:00–16:45 | 07:40 → 09:10 | Replant and water | routine |
| 16:45–21:15 | 09:10 → 18:10 | Day 3 free play: the fill spot has brightened, refill if you like; the restored place shows its first lived-in change (ambient creature: Could); wander | belonging |
| 21:15–21:40 (P) | D3 18:10 → D4 06:00 | Sleep sheet → Wake card: "Your Moonbeans are ripe." (frost path: 2 nights; no-jar open-sky Moonbeans are at "vine", ripe on D5) | anticipation |
| 21:40–22:00 | 06:00 → 06:40 | Harvest glowing Moonbeans: the first magical crop | wonder |
| 22:00–22:30 | 06:40 → 07:40 | Walk to the stall | |
| 22:30–23:00 (P) | 07:40 | Sell: one Moonbean ≈ three Turnips. End-of-build card: "Thanks for playing 0.3" · Report a bug · Keep playing | hooked |
| 23:00–30:00 | — | Buffer for slower players, the no-jar path, portrait play | |

**Alternate paths:** returning player sees **Continue · "The Lean Spring · Day 3 · 1 place restored"**; the veteran skips cards (Esc), plays WASD + E, and passive hints never block. Portrait is playable (one zoom step closer, full-width sheets); landscape is tuned. **Edge paths:** no WebGL, slow load (Retry after 10 s), storage blocked ("Progress won't be kept in this mode": Play anyway), save failure (leaf warning, auto-retry), unreachable tap (walk to nearest point, marker shakes), bag full (drops stay, glowing), stuck (Menu → Go home, free), Moonbean under cover (label explains; the bean waits). **Empty states teach:** empty Bag "Things you pick up go here"; empty Memories "Restore something to remember it".
**PT1 check questions:** What do you think happened here? What did the frost do? When did you go to bed each day? Did anything feel like a chore?

## 15. System catalogue

| System | Call | Reason |
|---|---|---|
| Hub slice + held-region edge; movement, auto-tool, saving | **0.3 Must** | Priorities 1, 2, 7; the edge is the first Notice. |
| Farming: Turnip / Moonbean | **0.3 Must / Should** | Priority 3; Moonbean is cut second (D-020). |
| Restoration ledger: one Repair → Remember | **0.3 Must** | Priority 4; the game's identity. |
| Discovery: one object + memory | **0.3 Must** | Priority 5; uses the Memory card, no dialogue system. |
| Weather jar: Jar of Rime, one effect | **0.3 Should** | Priority 6; cut first. |
| Gathering, day–night, sell box + seed stall, Journal (3 tabs), onboarding hints | **0.3** | Support the loop. |
| One ambient creature | 0.3 Could | Lived-in payoff only, no behaviour. |
| Inspect, Relaxed pace, hold-toggle, night mystery light | 0.3.1 | Cheap, high mystery value. |
| First inhabitant (talking), Rebuilds, second jar | 0.4+ | One new connection per build (V-03). |
| Friendship petals, Moments, People page | after the first inhabitant | Depth over count (V-05). |
| Season release + calendar growth | first landmark build | V-02; needs the season layer (§4). |
| Festivals | with the first release | Milestones, never chores. |
| Creatures with behaviour | per jar build | Each tied to a jar or a restoration. |
| Crafting (one workbench, ~8 recipes) | Phase 3 | Recipes unlock by restoring. |
| Timeless pace; natural rain (waters crops, pauses Moonbeans, never a loss) | later | D-022; weather as a gift. |
| Brush planting, fishing (reflex-free), decoration, house interiors, customisation | later | Each needs its own touch design or assets. |
| Stamina | not planned | S; only if playtests show a real problem. |
| Romance | out of scope | S. |
| Combat, crop death, timed quests, daily login, competitive MP, pay-to-skip | **never** | Anti-pillars. |

## 16. Open design questions for Sensei

1. **Season model:** confirm V-02 ("the year grows back"), knowing that fully cycling regions roughly quadruple region art late in the game, or pick "anchored regions" (§4) as the cheaper fallback? (Recommend: V-02, decide at the first release build.)
2. **Release order:** may releases follow the calendar (spring, summer, autumn, winter) so the year grows in order? This makes winter last and needs winter magical crops.
3. **Theme risk:** "someone loved those moments too much" can make restoring feel like taking something away. Should releases be framed as the held moment being **kept safe** (memory, fill spot) rather than lost? (Recommend: yes; it protects the cozy feel.)
4. **Friendship display:** a five-petal bloom with no numbers, and gifts that cannot fill the last two petals. OK?
5. **Moonbean needs no water**, only open sky. Is the contrast with Turnip the right first lesson about magic? (Recommend: yes.)
6. **Jar limits:** max 3 jars in the whole game, one fill per jar per day. Enough play without micromanagement?
7. **Solo scope:** 6 regions × full arcs for 4–6 inhabitants × 4+ festivals × 7 jars is a multi-year solo plan. Accept a 1.0 defined as hub + the four season regions, with `observatory` and `sanctuary` as the ending chapters, built last?
8. **Emotional depth vs cozy:** how heavy may the mystery get (grief, departure)? A line here guides WORLD.md and keeps the tone safe for a friend playing at night.
