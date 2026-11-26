# Advocate Position — Player Experience: Loop, Day, Systems, Journey, Input, HUD

Role: Game Designer + UI/UX Designer (Advocate lens) · Round 1 · Session isla-phase1-20261127-0042
Inputs read: CLAUDE.md, session.md (interview + concept-loop-sketch.png), docs/brief/01-game-brief.md, ASSETS.md, DECISIONS.md (D-001 to D-008), TASKS.md.
Skills applied: advocate-journey-mapping (Appendix D), advocate-interaction-design (Appendix E).

---

## Core recommendation

Keep Sensei's restoration circle as the long-term spine, but give it two things it lacks: a separate **daily heartbeat** (farming, which ticks overnight and brings players back) and an emotional payoff step (**Remember**: every restoration reveals a piece of the mystery). Build every input around **one shared model, "point at the thing, the character does the sensible thing."** Tap, click and keyboard all go through it, so phone and PC really are equal, not one ported to the other.

## Key argument

Picture Mika, Sensei's friend. She taps the link in a group chat at 11 pm, lying in bed, phone in portrait, with maybe ten minutes of attention. She has never played Stardew. If her first minutes are spent finding a hoe in a hotbar, reading tooltips, and planting seeds that won't grow until a sleep she will never reach, she closes the tab and never comes back. Sensei never gets her bug reports. To keep her, the first session has to show the whole promise of the game: *this broken place comes back to life because of me, and it remembers something.* Three things make that happen. (1) The first in-game day starts at 15:00, so a full evening → sleep → sprouts-in-the-morning cycle fits into about 12 real minutes. (2) The first restoration (a small repair) finishes inside the first 20–25 minutes and plays a short memory. (3) Every action is "tap the thing." The game picks the axe for the tree and the watering can for the dry seedling, so the hotbar holds only *choices* (which seed, which item), never *tools*. The same model works on PC: hover with the mouse and click, or walk with WASD and press E on the highlighted target. The design also leaves things out on purpose: no stamina, no crop death, no penalty for staying up late, no quest timers. Time of day is the only budget, and the reward for ending a day is seeing what changed overnight.

## Risks if ignored

- **The restoration loop turns into a chore list.** Projects read as "deliver 50 wood" with nothing visible happening. Players feel they are grinding toward a progress bar, not bringing a place back. The cozy and mystery tone falls apart within the first hour.
- **Touch gets treated as a port and phone players leave.** Tool-switching hotbars, small tap targets, a virtual stick fighting tap-to-move, text too small to read on a 6" screen. Friends on phones are the main playtest pool (D-004), so this cuts off the feedback loop that the whole development model depends on (D-006).
- **The first session ends before the payoff.** If crops need a sleep and restoration needs hours, a link-clicker leaves having seen only walking and tilling. The game's identity (restoration plus gentle mystery) has to show up before the first save-and-quit.

## Dependencies on other domains

- **Architect:** (a) an intent-based input layer (Move / Target / Act / Brush / Inspect) that devices map into, not device code inside gameplay systems; (b) tile-grid A* pathfinding for tap/click-to-move; (c) **DOM/HTML overlay UI over the WebGL canvas**, which gives text scaling, crisp text, ARIA menus and keyboard focus almost for free; (d) autosave on `visibilitychange` / pagehide plus mid-day resume (phones kill background tabs, and losing a day is a cozy violation); (e) a clock service with pause hooks (menus, dialogue, hidden tab, Timeless mode).
- **Artisan:** target-highlight outline that reads by shape/thickness, not hue alone; occlusion handling (dither-fade of objects between camera and player, plus a player silhouette behind objects) because I recommend **no camera rotation in v1**; crop and soil states readable without colour; night lighting that stays readable on a phone at low brightness; reduced-motion variants; restoration "in-progress" stages built from construction-pack props.
- **World Designer / Writer:** a first area whose sightlines teach (house visible from the dock, first ruin visible from the house); a mystery spine cut into small "memory" fragments, one per restoration; which villager(s) return first; cultural identity (the loop is identity-neutral; under a Filipino concept, "Restore" could be framed as bayanihan, with villagers who return helping to carry the work).
- **Strategist:** agreement on the v1 system cut in Appendix C and the "first sector only" content target.
- **Skeptic:** a first-30-minutes playtest script (Appendix D) run on a low-end Android phone in portrait and on a PC with keyboard only.
- **Asset gaps that block the feel (ASSETS.md §4):** a player character with chop/water/till/harvest animations is the single biggest moment-to-moment dependency. Also needed: crops with 4 growth stages, watering can, hoe or tilling tool, a pickaxe-equivalent (the hammer can stand in).

---

# Appendix: Full Design

## A. Core gameplay loop at three timescales

### A.1 Critique of the sketch loop (Explore → Gather → Farm & craft → Restore → Unlock)

What works: restoration as the centre is a real identity. It changes the question from "how much money did I make" to "what did I bring back," which fits cozy + gentle mystery and sets the game apart from profit-driven farm sims.

What needs fixing:

| # | Problem | Why it matters to the player | Fix |
|---|---|---|---|
| 1 | One circle stands in for three timescales. Chopping a tree (seconds), a day, and unlocking a sector (hours) all sit in the same ring. | There's no answer to "why log in *today*?" and no sense of the seconds-level feel. | Split into nested loops: Moment → Day → Restoration (A.2–A.4). |
| 2 | Farming is a step inside the circle. | Crops run on their own clock (they grow overnight). That clock is the daily pull back into the game, so it works as a heartbeat, not a step. | Farming becomes the **daily heartbeat** that *feeds* restoration (some projects need harvests) and pays for seeds. |
| 3 | "Unlock" is a reward, not something the player does, and nothing *emotional* happens between Restore and Unlock. | Restoration risks being purely mechanical. The mystery has no regular delivery point. | Add **Remember** after Restore: each completed project plays a short memory fragment (image + 2–4 lines) and adds a page to the Journal. The mystery arrives at the moment of greatest satisfaction. |
| 4 | Explore is placed first, but on day 1 there's nothing to explore with. | A new player has no goal. | The loop starts at **Notice**: the island *shows* you a broken thing (glow, ghost outline of what was there), then you gather for it. Exploration is the result of unlocking, so it sits after Unlock. |
| 5 | No player expression or choice. | A single fixed chain feels like a to-do list. | Keep **2–3 restoration projects open at once** so the player chooses what to bring back next. Decoration comes later (C). |

### A.2 Moment-to-moment (seconds): **Point → Act → Feel → Collect**

1. **Point** (0–0.5 s): the player indicates a target (tap / click / face it with WASD). The target gets an outline plus a small world-space verb label ("Chop", "Water").
2. **Act** (0.5–2 s): the character walks there if needed (pathfinding), auto-selects the right tool, and does one readable animation beat.
3. **Feel** (instant): a punchy, low-cost response: thunk + leaf burst + small wobble on the tree; water darkens the soil with a sheen; harvest makes the crop pop up with a little arc.
4. **Collect** (0.3 s): drops arc out and are pulled into the player within 1.5 m. A "+3 Wood" pill stacks bottom-left and fades after 2 s.

Rules: every action finishes its feedback in ≤ 2 s; nothing needs precise timing; holding repeats the action (hold on a tree to keep chopping); dragging across soil "brushes" plant or water onto up to 12 tiles in one gesture (A.2 delight, spec in E.5).

### A.3 Daily (one in-game day): **Wake → Tend → Venture → Return → Rest**

| Beat | Real time (Normal pace) | What happens | Why it gives the day meaning |
|---|---|---|---|
| Wake | ~0:10 | Morning card (one line, auto-dismiss): weather + **one thing that changed overnight** ("The well's roof is finished", "Sprouts!", "Low tide this morning"). | Anticipation is the reason to sleep and the reason to come back tomorrow. |
| Tend | ~2–3 min | Water and harvest the plot (brushing makes this fast); replant. | The heartbeat: small, reliable, satisfying. Rain days skip watering, which is a gift and never a loss. |
| Venture | ~6–7 min | Gather and explore toward an open restoration project; find forage and secrets; talk to a returned villager. | Player-chosen goal for the day. |
| Return | ~1–2 min | Craft at the workbench, deliver to restoration boards, sell surplus in the shipping crate. | Turns the day's haul into visible progress. |
| Evening (from 18:00) | woven in | Lanterns light up; **mystery things happen at night** (glows, sounds, a figure on the far shore) from 20:00. | Evenings have their own purpose instead of being dead time before bed. |
| Rest | ~0:15 | Sleep → Journal page: what you did today, what's coming tomorrow ("Turnips ready in 2 days", "1 plank left for the dock") → autosave. | Closure + a hook for the next session. |

### A.4 Long-term (seasons and restoration): **Notice → Gather → Grow & Craft → Restore → Remember → Unlock → (Explore) → Notice**

- The island is split into **sectors** (World Designer to define; e.g. home/farm, shore/dock, old village, woods, ruins/cove, summit). Each sector holds **3–5 restoration projects**.
- **Two project sizes:**
  - **Repairs** (well, bridge plank, signpost): one delivery, completes **instantly** with a transformation moment. Used early and often for quick satisfaction.
  - **Rebuilds** (dock, market stall, house of a returning villager): 2–4 stages. Each stage's materials are delivered, then it **advances overnight** (scaffolding and plank piles from the construction pack, visible in the world). Used for morning anticipation.
- **Partial deposits always allowed.** Nothing is all-or-nothing, and nothing is lost.
- **Every completion gives one of each:** a **Remember** (memory fragment, ≤ 20 s, skippable, replayable in the Journal) and an **Unlock** (pick from: new area/path, new seed or recipe, a returning villager, a convenience like the restored boat for fast travel or a rain barrel, or an ambient change like lanterns that light at night or birds that return).
- **Completing a sector** finishes a mystery "chapter" and opens the next sector's path.
- **Pacing target** (to be checked in playtests): early, one completion every 1–2 in-game days; later, every 3–4 days. Sector 1 is roughly 1.5–2 hours of play.
- **Seasons** (later, not v1): 14-day seasons are recommended (shorter than the genre norm) so players see the seasonal art (noel winter set) within a reasonable playtime. Restoration is never locked to a season. Crops are.

```
                 +----------- LONG-TERM (hours) -----------+
                 |  Notice -> Gather -> Grow&Craft -> Restore |
                 |     ^                               |      |
                 |  Explore <- Unlock <- Remember <-----+      |
                 +-------^---------------------|--------------+
                         | feeds               | new seeds, recipes, areas
                 +------ DAILY (≈12 min) ------v--------------+
                 |  Wake -> Tend -> Venture -> Return -> Rest |
                 +-------^------------------------------------+
                         | made of
                 +---- MOMENT (seconds) ----------------------+
                 |  Point -> Act -> Feel -> Collect            |
                 +---------------------------------------------+
```

---

## B. Day structure

| Decision | Recommendation | Reasoning (player-first) |
|---|---|---|
| **Day length** | **12 real minutes** at Normal pace: 06:00 → 02:00 game time (20 game hours ≈ 36 s per game hour). | A phone-sized session. Long enough to do a Tend + one Venture; short enough that "one more day" fits on a bus ride. |
| **Pace options** | Settings: **Normal (12 min) / Relaxed (18 min) / Timeless** (clock only moves when you sleep). | "No time pressure required" is met literally. Timeless also helps players with motor or cognitive needs. |
| **Clock pauses** | While any menu, dialogue, restoration board, crafting, shop or memory vignette is open, and while the tab is hidden. Clock keeps running indoors. | Reading should never cost time. Indoors stays meaningful (nothing exploity there). |
| **Day 1** | **Starts at 15:00** (a half day). | Lets a first-session player see evening → sleep → morning sprouts in ~12–14 minutes. |
| **Energy / stamina** | **None in v1.** Time of day is the only budget. | A second limiter adds a bar to watch, a food economy to balance, and a fainting punishment, all of which work against cozy. Time already limits how much you do. Food can later give *bonuses* (e.g. faster walking for the day), never be a requirement. Revisit only if playtests show days feel aimless. |
| **What ends a day** | (1) Sleep in bed **any time**: a bottom sheet shows "Sleep until morning?" plus a tomorrow preview. (2) At **00:00** the world dims slightly and the character yawns, with a soft line "It's late, home's that way" and a footprint trail toward home. (3) At **02:00** the character dozes off wherever they are and wakes at home. | **No penalty for (3)**: no coins lost, no item lost, no stamina debt. At most a friendly flavour line from a villager. Players stop at a good moment, not out of fear. |
| **Crops** | Unwatered crops **pause** growth; they never wither or die. Crops never get destroyed by accidental taps (auto-tool never hoes a planted tile). | Missing a day is fine. Coming back after a week away is a welcome, not a guilt trip. |
| **Days still matter because** | Overnight changes (crop growth, rebuild stages, villager arrivals), daily variety (weather, tide, forage spawns, a visitor), night-only mystery events, and the end-of-day Journal page with "tomorrow". | Meaning comes from anticipation and discovery, not from threats. |
| **Saving** | Autosave on sleep, **plus** a lightweight snapshot on area change, on tab hide, and every 2 game hours. Resuming puts you back mid-day where you were. | Browsers on phones kill background tabs. Losing 10 minutes to that is worse than any in-game penalty. Shown as a tiny leaf icon, not a modal. |

---

## C. System cut: v1 / later / never

"v1" = the first friend-playable build that contains the full loop for **one sector**.

| System | Call | Scope in v1 / reason |
|---|---|---|
| **Restoration** | **v1 (core)** | Sector 1 only: 3–4 projects (≥1 repair, ≥1 rebuild). It is the game's identity and has to be in the first build friends play. |
| **Farming** | **v1 (core)** | Till / plant / water / harvest; 4–5 crops (one fast 1–2-day starter crop); no quality tiers, fertiliser or sprinklers. It's the daily heartbeat. |
| **Gathering** | **v1 (core)** | Trees, rocks, fibre/weeds, beach forage; respawn on a schedule. Feeds restoration; assets exist (nature, beach-2). |
| **Crafting** | **v1 (minimal)** | One workbench, ~8 recipes, mostly restoration materials (plank, rope, brick) plus 1–2 useful items (rain barrel, path tile). New recipes are unlocked *by restoring*, which links the two loops. |
| **Day–night** | **v1** | Structures the day, carries the night-time mystery, and is cheap with dynamic lighting (D-002). |
| **Weather** | **v1 (sun + rain only)** | Rain waters crops (a gift). One particle system plus a lighting change. Storms and fog come later. |
| **Economy** | **v1 (minimal)** | One currency, a shipping crate, one seed stall. Coins appear only in bag/shop screens, **not on the HUD**, so profit stays secondary to restoration (per the sketch's premise). Restoration costs materials, never coins. |
| **Secrets / mystery** | **v1 (spine start)** | One memory per restoration, 2–3 small secrets (a dusk-only glow, a locked chest that opens after a restoration, an inscription), plus **Inspect** on anything (long-press / right-click → a one-line observation). The mystery is half the tone (D-005). |
| **Environmental storytelling** | **v1** | Ruin placement, abandoned objects, Inspect lines. Highest value per hour of dev time, and it uses existing assets. |
| **Villagers / relationships / quests** | **v1: 1 returning villager**, simple dialogue, no friendship levels or gifting. **Later:** 4–8 villagers, friendship levels, gifting, small requests. **No separate quest system:** restoration projects *are* the quests; villager requests appear on the same Journal page. | Characters are the critical asset gap (no rigged models). One villager proves the "people come back when the island heals" promise. |
| **Fishing** | **Later (first post-v1 addition)** | Assets exist (rods, floats, boats), but a fishing minigame is a full interaction design problem on touch. Done right later, it must not depend on reflexes: a tap-to-hook with a generous window and an assist toggle. |
| **Outdoor decoration** | **Later** | Fences, lanterns, benches and flowers are all in the assets, but grid placement on touch (place, rotate, move, undo) needs its own mode. High value, comes after the core loop. |
| **House interior building / decoration** | **Later-later** | Interior furniture is an asset gap (ASSETS.md §4). House *upgrades* come via restoration projects in the meantime. |
| **Seasons** | **Later** | Build the systems season-aware (data tables, tint hooks), but v1 ships one season. 14-day seasons when added. |
| **Animals** | **Later** | No assets and no rigs. Ambient wildlife returning after restoration (birds, crabs) is a cheaper earlier step (Artisan to judge). Farm animals after villagers. |
| **Never** | — | Combat or health bars; crop death; energy fainting penalties or coin loss; timed quests that fail; daily-login rewards or FOMO events; real-time crop growth tied to the wall clock; competitive multiplayer; any monetisation that touches gameplay; reflex-gated progression. **Romance/marriage: not planned**, because it needs a writing budget far beyond solo scope. Sensei's call to revisit. |

---

## D. Player journey: the first 30 minutes (journey-mapping skill output)

### D.1 Persona

- **Primary: "Mika"**, a friend of Sensei. Opens the link from a group chat on a mid-range Android phone, **portrait**, at night, ~10–15 min of attention, has never played a farming sim. Mood when arriving: curious, a little "do this for my friend" polite. Job she hires the game for: *"Give me a calm few minutes that feel like mine."*
- **Secondary: "Jo"**, PC player with mouse and keyboard who has played Stardew. Arrives expecting the genre. Job: *"Show me this is its own thing, fast."* Will try WASD first and will skip text.

### D.2 Entry points

```
[Group-chat link (phone)] --> [Loading] --> [Title: Begin] --> [Name] --> [Arrival scene]
[Link on PC browser]      --> [Loading] --> [Title: Begin] --> [Name] --> [Arrival scene]
[Returning visit]         --> [Loading] --> [Title: Continue · "Day 2, morning"] --> [Resume where left]
[Shared link to new build]--> [Loading] --> [Title: Continue + "What's new" (1 line)] --> [Resume]
           |
           v
   [WebGL / storage / load errors] --> [Plain-language card + Retry / Play anyway]
```

### D.3 Happy path

| Step | Time | Screen / View | User action | System response | Emotion | Notes |
|---|---|---|---|---|---|---|
| 1 | 0:00 | Loading | Waits | Island silhouette fills in as progress; one atmospheric line. Playable target: ~15 s on 4G (Architect to confirm budget). | Curious, impatient | No splash logos. No "tap to start" unless audio unlock needs it (then do it with Begin). |
| 2 | 0:15 | Title | Taps **Begin** (the only primary button) | Fades straight into the game. Settings is a small gear icon. | Neutral → ready | First visit shows only Begin. No account, no permissions. |
| 3 | 0:20 | Name sheet | Types a name or keeps the suggested one | Single field, a pre-filled suggestion, a large **Continue** button. | Light ownership | Appearance options are later. Never more than one field. |
| 4 | 0:30 | Arrival (15:00, golden light) | Watches 6 s: rowboat bumps a broken dock | A 2-line letter card: inheritance + one strange detail (World Designer). Auto-continues; tap to skip. | Intrigued | The mystery hook happens in the first 30 seconds. |
| 5 | 0:45 | Dock | Taps the path ahead (phone) / presses W or clicks (PC) | Faint glowing footprints lead toward the house, which is visible on screen. Tap ripple marker; character walks. | Oriented | **Teaches movement by doing.** No "use WASD" text. If idle for 8 s, the footprints pulse once; after 20 s the matching control icon appears briefly (tap icon on touch, WASD on PC). |
| 6 | 1:30 | House door | Taps the brambles blocking the door | Outline + "Clear" label; character pulls them by hand (3 short tugs). +Fibre pill. | Competent | **First interaction teaches "tap the thing."** Fibre is useful later. |
| 7 | 2:30 | Inside house | Taps the old chest | Chest lid opens (chest-01 animation): tools + seed pouch. One line: "Someone left these for you." | **Delight** | Tools added at once. Hotbar slides up holding only the **seed pouch**: the game never asks you to equip a tool. |
| 8 | 3:30 | Farm plot (3×3, pre-cleared, by the house) | Taps a soil tile while holding seeds | Auto-till → plant in one tap. On the second tile a soft hint: "Drag across the soil to plant several." | Capable | Brushing (drag) is learned here, and offered not forced. |
| 9 | 5:00 | Farm plot | Taps or drags over planted tiles | Auto-water (can is picked automatically); dry/wet change shown by colour **and** sheen/texture. | Satisfied | Starter crop sprouts overnight and is ready on Day 3. |
| 10 | 6:00 | House → yard | Notices a **glowing ghost outline** of a roofless well beside the house | Tap → Restoration board (bottom sheet): "Old Well — 4 Wood, 2 Plank, 3 Fibre." Fibre already ticked 1/3. | Purpose | First restoration is a **Repair**: small, completes instantly. Board shows icons + fill, no long text. |
| 11 | 6:30–10:00 | Shore / woods edge | Taps trees, weeds; hold to repeat | Chop, leaf burst, logs pulled into bag. Toasts stack. | Flow | Nearby resources are placed so the well's needs are met within ~3 min. |
| 12 | 10:00 | Workbench (next to well) | Taps workbench → taps **Make Plank ×2** | Recipe card shows inputs → output; Make button; plank pops out. | Competent | Crafting is taught by need, not by a tutorial. |
| 13 | 11:00 | Well | Taps well → **Restore** | ~6 s transformation (dust → stones settle → water shimmers). Then **Remember**: an illustrated memory, 3 lines. Journal pulses once. | **Delight + wonder** | The game's identity, delivered at ~11 min. Skippable, and replayable from the Journal. |
| 14 | 12:00 | Yard at dusk (18:00+) | Explores | Lanterns flicker on near the house. Across the water, a faint light blinks at 20:00. Inspect: "Someone's out there. Or something." | Curiosity | **Night mystery beat.** Gives the evening a purpose. |
| 15 | 13:00 | Bed | Taps bed → "Sleep until morning?" | Journal page: "Today: you restored the Old Well. Tomorrow: your seeds will sprout." Leaf icon shows the save. | Closure, warm | A natural stopping point for Mika. |
| 16 | 13:30 | Morning, Day 2 | Steps outside | Morning card: "Sprouts!" The plot shows seedlings. Two projects are now open: the Dock (rebuild) and the Signpost (repair). | Anticipation, choice | **Agency**: the player picks the next goal. |
| 17 | 14–24 | Shore / woods | Gathers, crafts rope, delivers dock stage 1, waters crops | Dock stage 1 delivered → "Workers will finish this overnight" (or the returning villager does it, depending on the story). Signpost repair completes → 2nd memory + map reveals the next path. | Flow, ownership | Map fills in as you explore (the map is a reward, not a chore). |
| 18 | 24–30 | Path to next area | Follows the newly revealed path | New area teaser plus the first sight of the villager's broken house. Journal: "Who lived here?" | Hooked | Ends on an open question: a reason to come back. |

### D.4 Alternate paths

- **Returning player:** Title shows **Continue** as primary with "Day 2 · Morning · Old Well restored" so they remember where they were. One "Last time…" line on resume. New Island moves into Settings → Saves (prevents accidental overwrite).
- **Genre veteran (Jo):** skips the letter (tap/Esc), plays WASD + E. All hints are passive (glows, footprints) and never block, so he can ignore them and reach the well on his own. Brushing with click-drag lets him plant fast.
- **Phone landscape vs portrait:** landscape is the primary layout; **portrait is fully playable** (camera zooms one step closer, hotbar 4 visible slots, bottom sheets go full-width). Show a one-time dismissible hint "Turn sideways for a wider view", never a blocking "rotate device" screen.
- **Wanders off the path:** no invisible walls in the starter area beyond natural geography. The footprints stay, faintly, and the Journal's top entry always names the next obvious thing ("Look around the house").

### D.5 Error and edge paths

| Situation | What the player sees | Recovery |
|---|---|---|
| WebGL unavailable / GPU blocklisted | Card: "Your browser can't show 3D right now." + steps (update browser / try Chrome or Safari). | Link to retry. No stack trace. |
| Slow or failed asset load | Progress stalls for >10 s → "Still loading… slow connection?" plus Retry. | Retry resumes cached assets. |
| Storage blocked (private browsing, storage full) | On Begin: "Progress won't be kept in this browser mode." Play anyway / How to fix. | The game still runs. Warning repeats once in the sleep Journal page. |
| Save write fails | Leaf icon turns into an outlined warning; a tap explains it. | Auto-retry on next autosave trigger. Never a modal mid-play. |
| Tab backgrounded / phone locked | Clock pauses; snapshot saved. | Resume exactly where left. |
| Low frame rate on weak phone | After ~10 s below threshold: "Switch to Light graphics for smoother play?" | One-tap accept; changeable in Settings. |
| Unreachable target (tap on water, blocked tile) | Character walks to the nearest reachable point; the marker does a small shake (no text). | — |
| Bag full | Toast "Bag full". Drops stay on the ground glowing and **never despawn**. | Chest by the house; bag size grows via restoration unlocks. |
| Stuck in geometry / lost | Menu → **Go home** (always available, free, no time cost). | — |
| Late night far from home | 00:00 nudge + footprints home; 02:00 doze → wake at home. | No penalty. |
| Empty states | Empty bag: "Things you pick up go here." Empty Journal Memories: an outline of a page, "Restore something to remember it." Empty plot: the soil shows a faint dotted grid when you hold seeds. | The empty state *is* the instruction. |

### D.6 Friction and delight annotations

- **Friction:** Step 1 (loading) is the biggest drop-off risk for link-clickers. Mitigation: small first-load payload (only the starter area's assets), progressive load of other sectors, island silhouette as progress.
- **Friction:** Step 5. Players don't know they can tap the ground. Mitigation: footprints + an idle hint after 8/20 s; tapping *anything* works.
- **Friction:** Step 8. Brushing could misfire as movement. Mitigation: the brush only starts if the drag *begins on a valid tile for the held item*; otherwise the drag moves the character (E.5).
- **Friction:** Step 10. Material names mean nothing yet. Mitigation: icons with fill counts; tapping a material icon highlights where to get it ("Trees" outline pulse on nearby trees).
- **Friction:** Step 14. Night may be too dark on a dim phone. Mitigation (Artisan): night grading keeps value contrast; lanterns and the player have a soft light radius.
- **Delight:** Step 7, the chest opening with tools (existing animated asset).
- **Delight:** Step 13, the first transformation + memory (the core emotional promise).
- **Delight:** Step 16, sprouts after the first sleep. The first-day-at-15:00 trick makes this reachable in one sitting.
- **Delight:** Drag-brushing a row of seeds feels like painting.
- **Delight:** Inspect lines on everyday objects, which reward curiosity with small mystery crumbs.

---

## E. Input design (interaction-design skill output)

### E.1 Principle: one intent model, three devices

Gameplay systems only ever receive **intents**: `Move(dest | dir)`, `Target(entity|tile)`, `Act(target)`, `Brush(tiles[])`, `Inspect(target)`, `SelectSlot(n)`, `Menu(id)`. Devices map into them.

| Intent | Mouse + keyboard | Touch | Gamepad (later) |
|---|---|---|---|
| Move | **WASD / arrows** (screen-relative: W = up-screen) **or** left-click ground (pathfind) | **Tap ground** (pathfind, ripple marker). **Press-and-drag on ground** = character follows finger while held. Optional **virtual stick** (Settings) | Left stick |
| Target | Mouse hover; with keyboard movement, auto-target = nearest valid interactable in the facing arc within 1.5 m | Tap the object | Auto-target in facing arc |
| Act | Left-click target (walks there if far) · **E / Space** on auto-target | Tap target · **Action button** (bottom-right) on auto-target | A |
| Repeat | Hold click / hold E | Hold on target | Hold A |
| Brush (plant/water many) | Click-drag across tiles | Drag that **starts on a valid tile** for the held item | Hold A + move |
| Inspect | **Right-click** · **F** on auto-target | **Long-press** (500 ms) on object | Y |
| Hotbar | **1–8**, **mouse wheel** cycles | Tap slot; swipe the strip to page | LB / RB |
| Zoom (3 snapped steps) | **+ / −**, **Ctrl + wheel** (also catches trackpad pinch) | Pinch | Right stick up/down |
| Bag / Journal / Map | **I or Tab** / **J** / **M** | Menu button → tabs | Start |
| Pause / back | **Esc** | Menu button / Back on sheet | B |
| Camera rotate | **None in v1** | None | — |

Why tap-to-move is the touch default and not the virtual stick: a stick costs a permanent thumb and screen corner, fights with tap-to-act, and is hard to steer precisely on an isometric grid. Tap-to-move pairs naturally with "tap the thing." The stick stays as an option for players who want it (when enabled, tap-to-move is still available).

Why the mouse wheel cycles the hotbar rather than zooming: hotbar switching is frequent and genre-familiar; zoom is rare and has only 3 steps.

### E.2 Smart tool (auto-tool) rules

The **held item only matters when it is valid on the target**; otherwise the target decides.

| Target | Result | Held-item override |
|---|---|---|
| Wild tree / stump | Chop (axe), 3 hits | — |
| Rock | Break (hammer/pick), 2 hits | — |
| Weed / bramble / fibre | Pull by hand | — |
| Grass in farm zone | Till | Seeds held → till + plant in one action |
| Tilled empty soil | Hint "Hold seeds to plant" (no-op) | Seeds → plant |
| Planted, dry | Water | — |
| Planted, watered, growing | Inspect (days left) | — |
| Ready crop | Harvest | — |
| Water edge | Refill can | Rod (later) → fish |
| Villager | Talk | Gift item (later) → gift |
| Ruin / project | Open Restoration board | — |
| Workbench / chest / bed / crate / stall | Open its sheet | Crate + item held → ship that stack |
| Forage item | Pick up | — |

**Error prevention:** auto-tool **never** destroys a planted crop, a placed object or a restored structure. Removing those is a deliberate action (later: Move/Pick up in decoration mode).

### E.3 Camera

- Fixed isometric angle, **no rotation in v1**. Occlusion is solved by fading objects that sit between the camera and the player (dither fade) and drawing a silhouette of the player when behind geometry. Level design rule (World Designer): nothing interactable on the hidden side of a building.
- **Zoom: 3 snapped steps.** Default depends on viewport, so a phone in portrait sees roughly the same *useful* area around the player as a PC (about 10–12 tiles across the narrow axis). Camera follows the player with a soft lag; it does not lead the player unless reduced motion is off.
- Revisit 90° snap rotation only when outdoor decoration arrives (placement benefits from seeing every side).

### E.4 State matrix: World Target (any interactable)

| State | Outline | Label (world-space) | Cursor / touch | Motion | When active |
|---|---|---|---|---|---|
| Default | none | none | default | none | Not targeted |
| Hover (mouse) | 2 px soft outline, warm tone | verb + key glyph ("E Chop") | pointer hand | none | Mouse over |
| Focus (keyboard auto-target) | 3 px outline + small ground ring | verb + key glyph | — | ring breathes (off under reduced motion) | Nearest valid in facing arc |
| Selected (touch tap) | 3 px outline + ground ring | verb, no glyph | — | ring tightens once | Tapped |
| Pending (walking to it) | outline stays | verb | — | path dots to target | Player pathing |
| Active (acting) | outline stays | hidden | — | object reacts (wobble, burst) | Action playing |
| Success | outline off | "+3 Wood" pill rises | — | drop arcs into player | Action done |
| Blocked / Error | dashed outline | reason ("Needs Hammer", "Bag full") | not-allowed cursor | small horizontal shake 150 ms (fade under reduced motion) | Invalid target or precondition unmet |
| Disabled (not yet interactive) | none | Inspect-only (long-press/right-click) | default | none | e.g. a locked gate before its unlock |

Outline is distinguished by **thickness and dash pattern**, never by hue alone.

### E.5 State matrix: Brush (drag-to-plant / water)

| State | Visual | When |
|---|---|---|
| Armed | Valid tiles show a faint dotted grid | Holding seeds or near dry crops |
| Painting | Each crossed tile gets a numbered dot (max 12); invalid tiles skipped with an X | Drag in progress |
| Committed | Character works through the queue; dots clear one by one | Release |
| Cancelled | Dots fade | Drag back to start tile, Esc, or two-finger tap |
| Empty | Brush doesn't start; drag becomes movement | Drag began on an invalid tile |

Engineering note: if brush costs too much for v1, cut it to "tap each tile" plus hold-to-repeat along the facing direction. It is a **should**, not a launch blocker.

### E.6 State matrix: Action button (touch) and Hotbar slot

| State | Action button (64 px circle, bottom-right) | Hotbar slot (≥ 48 px) |
|---|---|---|
| Default / Empty | Hidden when no target in range | Empty: faint dashed square |
| Ready | Shows target's verb icon (axe, droplet, hand, speech) | Item icon + count bottom-right |
| Focus (keyboard/gamepad) | — | 3 px focus ring, high-contrast |
| Pressed | Scales to 92 %, 100 ms | Scales to 92 %, 100 ms |
| Selected | — | Raised + thick top border + item name above strip for 1.5 s |
| Pending | Radial fill while hold-repeat runs | — |
| Success | Icon pulses once | Count ticks (number animates under motion-ok) |
| Blocked | Icon greys with a small lock/slash glyph; tap shows reason | Count "0" greyed, item stays (shows you know the recipe) |
| Disabled | Greyed, 40 % opacity, still readable | — |

### E.7 Transitions

```
[Default] --hover/focus/tap--> [Targeted] --act--> [Pending: walking] --arrive--> [Active] --> [Success] --> [Default]
                                   |                       |                         |
                                   +--invalid--> [Blocked] +--target gone--> [Default]  +--bag full--> [Blocked: drops stay]
```

Timings: micro-feedback 100–200 ms; state changes 200–300 ms; sheets slide 250 ms; restoration transformation 4–6 s (skippable after 1 s).

### E.8 Component API (for the Architect's UI layer)

```
WorldTarget
  props: entityId, verb, glyph?, state: 'default'|'hover'|'focus'|'selected'|'pending'|'active'|'success'|'blocked'|'disabled', reason?
  events: onAct, onInspect, onHoldStart, onHoldEnd

ActionButton
  props: icon, label (aria), state, holdProgress (0..1)
  events: onPress, onHoldStart, onHoldEnd

HotbarSlot
  props: index, item?, count, selected, state
  events: onSelect, onLongPress (item info)

Sheet (bottom sheet on touch / centred panel on desktop)
  props: title, primaryAction{label, enabled}, secondaryAction?, dismissible
  events: onPrimary, onDismiss
```

### E.9 Responsive behaviour

| Viewport | Layout |
|---|---|
| Desktop ≥ 1024 px | Hotbar 8 slots bottom-centre; key glyphs on labels; panels centred, max 720 px wide; no Action button. |
| Tablet 768–1023 | Hotbar 8; Action button shown if touch detected; panels as large centred sheets. |
| Phone landscape | Hotbar 5 visible + page arrow; Action button bottom-right; menu top-right; sheets slide from the right edge or bottom, ≤ 60 % width. Safe-area insets respected (notches). |
| Phone portrait | Zoom one step closer; hotbar 4 visible; Action button above the hotbar on the right; sheets full-width from the bottom. |
| Input switching | Last-used input wins: key glyphs appear when a key is pressed and hide on touch. Hybrid laptops work without a setting. |

### E.10 Content constraints

- World verb labels ≤ 10 characters ("Chop", "Water", "Restore"); toasts ≤ 28; dialogue boxes ≤ 3 lines × ~40 characters on a phone, advanced by tap/E (no auto-advance unless a setting says so).
- Plan for 30–50 % text expansion (relevant if a Filipino/Tagalog localisation is added). No text baked into textures; all strings in data tables.
- Time shown as 24 h or 12 h per locale setting; numbers use grouping per locale.

### E.11 Accessibility baseline (v1, not optional)

- [ ] **Text size:** Settings scale 100 / 125 / 150 / 175 %. Body ≥ 16 CSS px on phone at 100 %. All UI in the DOM overlay so it scales cleanly.
- [ ] **Contrast:** HUD text on solid or blurred backing plates (≥ 4.5:1), never directly on the 3D scene; UI elements ≥ 3:1.
- [ ] **Colour-blind safe:** every state has a second cue. Dry vs watered soil = colour + sheen/texture; ready crop = sparkle + gentle bob + leaf-tick icon on Inspect; target outline = thickness/dash; restoration progress = fill + count. Validate with deuteranopia/protanopia/tritanopia simulation.
- [ ] **No time pressure required:** Relaxed and Timeless pace; clock pauses in all menus; nothing fails from lateness.
- [ ] **Reduced motion:** follows `prefers-reduced-motion` plus a Settings toggle. Disables camera shake, screen flashes, idle bobbing, ring breathing; shortens transformations to a crossfade; lowers particle counts.
- [ ] **Motor:** "Hold to repeat" can be switched to "Tap to toggle repeat"; touch targets ≥ 48 px (games need more than 44); no simultaneous multi-touch required (pinch zoom has +/- button alternatives in Settings).
- [ ] **Keyboard-complete:** the whole game, menus included, is playable with keyboard only; visible focus rings; logical tab order in sheets; Esc always closes the top sheet. Key remapping later.
- [ ] **Screen readers:** a 3D world can't be fully screen-reader accessible, but **all menus and sheets are real DOM** with roles (`dialog`, `tablist`, `listbox`), `aria-live="polite"` for toasts and save state, and labelled icon buttons.
- [ ] **Audio:** every gameplay-relevant sound has a visual cue; optional captions for mystery sounds ("[a bell, far off]").
- [ ] **Photosensitivity:** no full-screen flashes; lightning (later) is soft.

---

## F. HUD and menu inventory

### F.1 HUD (minimal; diegetic where possible)

| Element | Position | Always on? | Diegetic alternative / notes |
|---|---|---|---|
| Clock + day + weather | Top-left pill: sun/moon arc + "Day 3 · 14:20" + weather glyph | Yes (can shrink to the sun/moon arc only, in Settings) | Lighting already tells the time; the pill is for precision. |
| Menu button | Top-right, 48 px | Yes | Opens the hub (Bag / Journal / Map / Settings). |
| Hotbar | Bottom-centre | Yes; auto-hides after 6 s idle on PC, returns on any input | Holds choices (seeds, items), never tools. |
| Action button | Bottom-right (touch only) | Only when a target is in range | — |
| Pickup toasts | Bottom-left, stack of 3 | Transient | `aria-live` polite. |
| World labels | Above target | Transient | Verb + key glyph (PC) / verb only (touch). |
| Save indicator | Small leaf next to the clock | Only while saving or on save failure | — |
| **Not on HUD** | Coins, quest tracker, minimap, energy bar | — | Coins live in Bag/Shop; goals live in the Journal and are *shown in the world* (glowing outlines, scaffolding); the map is a hand-drawn page that fills in as you explore. |

Diegetic choices: restoration progress = scaffolding and material piles in the world; crop readiness = the crops themselves; time = light and lanterns; the "quest log" = the player's Journal; the map = a drawn map that reveals itself; the end-of-day summary = a Journal page.

### F.2 Screen list (v1)

1. **Loading**: island silhouette progress; errors per D.5.
2. **Title**: Begin (first visit) / Continue (returning, with a save summary line); gear → Settings. "What's new" line when the build changes (supports Sensei's playtest loop).
3. **Name sheet**: one field.
4. **In-game HUD** (F.1).
5. **Menu hub** (tabs): **Bag** (inventory grid, start 24 slots; item detail on select) · **Journal** (Today / Restoration projects / Memories / Notes) · **Map** · **Settings**.
6. **Workbench / Crafting sheet**: recipe list (known only), inputs with have/need, Make and Make ×N.
7. **Restoration board sheet**: ghost image of the restored state, material icons with fill, Deliver all / Deliver chosen, stage indicator for rebuilds.
8. **Shop sheet** (seed stall): buy only in v1; coin balance shown here.
9. **Shipping crate sheet**: drop stacks in; tomorrow's earnings preview.
10. **Chest sheet**: two-grid transfer, tap to move a stack.
11. **Dialogue box**: portrait (if available), name, ≤ 3 lines, tap/E to continue, choices as full-width buttons.
12. **Memory vignette**: full-screen illustration + lines; Skip after 1 s; replayable from Journal.
13. **Sleep sheet**: "Sleep until morning?" + tomorrow preview → **Day-end Journal page** → **Morning card**.
14. **Settings**: Text size · Day pace (Normal/Relaxed/Timeless) · Reduced motion · Colour-blind aids (extra patterns) · Controls (tap-to-move / virtual stick; hold vs toggle repeat) · Graphics (Auto/Light/Full) · Audio (music, SFX, ambience, captions) · Saves (export/import save file as a backup; new island with confirm) · Key bindings (later).
15. **System cards**: WebGL unsupported · Storage unavailable · Load failed (Retry) · Low performance suggestion · Orientation hint (non-blocking).

### F.3 Interaction rule for all sheets

One primary action per sheet (filled button, bottom-right on desktop, full-width bottom on phone); a secondary action as a ghost button; Back/Esc/tap-outside closes (except destructive confirms). Opening any sheet pauses the clock; the 3D scene stays visible but dimmed behind it, so the player never loses their place.

---

## Quality checks (from both skills)

Journey mapping: every step has an emotion ✔ · error paths per failable step ✔ (D.5) · empty states designed ✔ · mobile path considered ✔ (portrait + landscape) · all entry points ✔ · first-time vs returning ✔ · friction mitigations ✔ · delight moments ✔.
Interaction design: 8+ states per component ✔ · keyboard navigation for all interactive elements ✔ · ARIA for non-text elements ✔ · touch targets ≥ 48 px ✔ · loading/error with recovery ✔ · empty states ✔ · transitions purposeful with reduced-motion variants ✔ · responsive phone/tablet/desktop ✔.

## Open questions for Sensei (via Chief Architect)

1. Is **no stamina** acceptable, or do you want energy as part of the farming fantasy? (Recommendation: none in v1.)
2. Who finishes rebuilds overnight: unseen "workers", the returning villager(s), or the island itself (magic-realist)? This choice shapes the mystery's tone. World Designer to propose.
3. Is it OK for coins to be hidden from the HUD, deliberately making profit secondary?
