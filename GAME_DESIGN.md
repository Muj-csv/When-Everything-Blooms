# GAME_DESIGN.md: Isla design source of truth

Owner: Advocate (Game Designer + UI/UX). Status: **Phase 1 proposal to Sensei**; no production code. Binding: `CLAUDE.md`, rulings R-01–R-12.
Scope: this file is **concept-agnostic**. It says "the island", "the restoration ledger", "the mystery", "the home".
Names, places, culture, story and the specific first restoration live in `docs/design/WORLD.md`. Pasintabi, the recommended
concept, appears here only as a labelled *example*. Research evidence lives in `docs/research/REFERENCE_GAMES.md`.
All numbers are **tuning values in data tables**, not constants. Playtests change them.

## 1. Vision
A forgotten island comes back to life **by your own hands**. Each place you restore shows you something it remembers,
so the mystery of the island arrives as a reward for your work. The days are calm, the evenings are curious, and
a session fits ten minutes on a phone in bed as well as an hour at a desk.

### Design pillars
1. **Bring it back by hand.** Restoration is physical, visible and player-driven: materials go in, the world changes
   on screen. Nothing fixes itself without the player's work.
2. **Every restoration remembers.** Each completed project gives a short memory. The mystery is told through places
   and objects, never through walls of text.
3. **Calm days, curious nights.** No pressure, no failure. Daylight is for tending; evening has its own small purpose.
4. **Point at the thing.** One input model: you point at what you care about and the character does the sensible
   thing. Phone and PC are equal, neither is a port.
5. **A good ten minutes.** Every session can end at a satisfying point. Stop, close the tab, lose nothing.

### Anti-pillars: Isla never has
- Combat, health bars, or anything that can kill the player or a crop.
- Fail states: failed quests, quest timers, lost items, coin penalties, fainting punishments.
- Hidden timers, or anything that expires because the player didn't know about it.
- Real-time-clock gating: no events tied to the device date, no daily-login rewards, no FOMO events, no growth
  while the game is closed.
- Paying coins to skip restoration. Restoration costs effort and materials, never money.
- Monetisation that touches gameplay; reflex- or precision-gated progression.
- Blocking tutorials, text walls, or "press X to continue" lessons. Teach by doing.
- Auto-actions that destroy the player's work (auto-tool never touches a planted tile, a placed object or a restored structure).

Research basis (paraphrased; see `REFERENCE_GAMES.md`): visible, optional, forgiving pressure is accepted; hidden or
wall-clock pressure draws the strongest backlash. Self-repairing restoration reads as passive; staged, material-driven
projects with a visible payoff are the open gap Isla aims at.

## 2. Core loop at three timescales

| Timescale | Loop | Purpose |
|---|---|---|
| Moment (seconds) | **Point → Act → Feel → Collect** | Every action gives readable feedback in ≤ 2 s. |
| Day (one in-game day, ~10–12 real min) | **Wake → Tend → Venture → Return → Rest** | The heartbeat: something changed overnight, something waits for tomorrow. |
| Long-term (days to seasons) | **Notice → Explore → Gather → Farm & craft → Restore → Remember → Unlock** | The spine: the island comes back, area by area. |

**Moment rules:** the target highlights before anything happens; the character walks there if needed, picks the right
tool and plays one beat (thunk, leaf burst, soil darkens); drops arc into the player; a "+3 Wood" pill shows.
Holding repeats the action. Nothing needs timing.

**Day beats:** *Wake* (wake card names one overnight change) · *Tend* (water, harvest, replant, 2–3 min) ·
*Venture* (gather and explore toward an open restoration) · *Return* (deliver to the ledger, sell surplus) ·
*Rest* (sleep any time; sleep card shows Today / Tomorrow; autosave).

### Long-term loop (builds on Sensei's sketch: Explore → Gather → Farm & craft → Restore → Unlock)

```mermaid
flowchart LR
    N["Notice<br/>a ghost outline of what was here"] --> E["Explore<br/>find the way to it"]
    E --> G["Gather<br/>wood, stone, fibre, forage"]
    G --> F["Farm & craft<br/>crops and made materials"]
    F --> R["Restore<br/>deliver to the ledger; the place changes"]
    R --> M["Remember<br/>a memory card: the mystery advances"]
    M --> U["Unlock<br/>path, seed, recipe, resident, comfort"]
    U --> N
    D(("Daily heartbeat:<br/>crops grow overnight")) -. feeds .-> F
    U -. new seeds and areas .-> D
```

Changes to the sketch: **Notice** starts the loop (a new player needs a visible goal before exploring means anything);
**Remember** lands the mystery at the moment of greatest satisfaction; **farming** also runs as its own daily clock.

## 3. Day structure and time rules

| Rule | Value / behaviour |
|---|---|
| Day span | 06:00 → 02:00 game time (20 game hours). |
| Day length | `dayLengthRealMinutes`, a data value. 0.3 ships at **10** (30 real s per game hour); range 10–12. |
| Day 1 | Starts at **15:00**, so evening → sleep → morning sprouts fit inside the first session. |
| Clock pauses | Any sheet, card, dialogue or menu; title screen; hidden tab or locked phone. Runs indoors. |
| Sleep | Bed, any time. "Sleep until morning?" sheet with a Tomorrow preview. Before 18:00 it adds "It's still early." |
| 00:00 | Soft nudge: world dims slightly, one line ("It's late. Home is that way."), footprints toward home. |
| 02:00 | Character dozes off wherever they are and wakes at home at 06:00. **No penalty of any kind.** |
| Overnight | Crops grow, ledger stages advance (Rebuilds), sell box pays out, soil dries. Shown on the wake card. |
| Pace setting | Normal (data default) / Relaxed (+50 %) in 0.3.1; Timeless (clock moves only when you sleep) later. |
| Wall clock | Never read. Game time is the only time. Nothing happens while the game is closed. |

### Cozy rules
- **No stamina in 0.3.** Time of day is the only budget. Revisited at the week-6 gate (R-08), only if playtests show
  "days feel aimless" *and* late bedtimes. The first fix to try is day length or content, not a second limiter.
- **Crops pause, never die.** An unwatered crop droops slightly and waits. Coming back after a week is a welcome.
- **No fail states.** Partial deliveries are kept forever. Dropped items never despawn. Nothing expires.
- **Pause and save anywhere.** Autosave on sleep, on `visibilitychange`/`pagehide`, on area change and every 2 game
  hours. Resume puts you back mid-day where you were. A small leaf icon shows saving; never a modal.
- **No real-time-clock gating** (see anti-pillars).

## 4. System catalogue

| System | Call | Reason |
|---|---|---|
| Restoration ledger | **v1 (0.3: one Repair)** | The game's identity; must be in the first friend build (R-08). |
| Farming | **v1 (0.3: 1 crop, 2nd is a Should)** | The daily heartbeat. No quality tiers, fertiliser or sprinklers in v1. |
| Gathering (trees, rocks, weeds, forage) | **v1 (0.3)** | Feeds restoration; nature and beach assets exist. |
| Day–night | **v1 (0.3)** | Structures the day; carries night-time mystery cheaply with lighting. |
| Sell box + seed stall, one currency | **v1 (0.3)** | Minimal economy that keeps seeds flowing. |
| Memory cards (Remember) | **v1 (0.3: one)** | Delivers the mystery as a reward (R-08). |
| Onboarding hints (footprints, idle pulse) | **v1 (0.3)** | Teaching by doing, no tutorial screens. |
| Inspect (one-line observations) | 0.3.1 | Highest mystery value per hour; cheap once the dialogue box exists. |
| Returning resident (talking villager) | 0.3.1 | Needs dialogue UI + character variant (R-07); proves "people return as the island heals". |
| Rebuild projects (overnight stages) | 0.3.1 | Morning anticipation; scaffold props exist. |
| Rain (sun + rain only) | 0.3.1 | Rain waters crops: a gift, never a loss. |
| Crafting (one workbench, ~8 recipes) | Phase 3 | Recipes unlock by restoring, linking the loops. Largest single add (~8 h). |
| Night mystery events (a light, a sound) | 0.3.1 | Gives evenings purpose; one light + one Inspect line. |
| Brush (drag to plant/water many tiles) | later | Delight, not a blocker; tap + hold-to-repeat covers it. |
| Fishing | later | Must be reflex-free (generous hook window, assist toggle); a full touch design problem. |
| Outdoor decoration | later | Placement on touch needs its own mode (place, rotate, move, undo). |
| Seasons | later | Systems are season-aware in data from day one; v1 ships one season. 14-day seasons proposed. |
| Animals / ambient wildlife | later | No assets or rigs. Ambient wildlife returning after restoration comes first. |
| Villager friendship, gifting, requests | later | Requests live on the ledger/Journal; no separate quest system. |
| House interior decoration | later-later | Interior furniture is an asset gap; house upgrades come via restoration. |
| Stamina / energy | not in v1 | See cozy rules. If ever added: food gives bonuses, never requirements; no fainting. |
| Combat, crop death, timed quests, daily login, competitive MP, pay-to-skip | **never** | Anti-pillars. |
| Romance / marriage | not planned | Writing budget beyond solo scope. Sensei's call. |

## 5. The restoration ledger

The ledger is the island's to-do list, shown **in the world first** (ghost outlines, scaffolding, material piles) and
in the Journal second. It lists every known project per area with its stage and what it still needs.

**Stages** (every project, data-driven):

| Stage | World look | Player sees |
|---|---|---|
| 1. Overgrown | Ruin, weeds, broken pieces; a faint ghost outline of what stood there | Tap → ledger card with icons and fill |
| 2. Scaffold (Rebuilds only, 1–3 sub-stages) | Scaffolding, plank piles, tarps from the construction pack | Each delivered stage completes **overnight**; wake card names it |
| 3. Restored | The finished structure; 4–6 s transformation (dust → settle → shimmer), skippable after 1 s | Remember card, then Unlock |
| 4. Lived-in | A few days later: light in a window, laundry, birds, a resident | Ambient payoff; no action required |

**Project types:** **Repair** (one delivery, completes instantly; early and frequent) and **Rebuild** (2–4 staged
deliveries with overnight progress). Keep 2–3 projects open at once from the first week so the player chooses.

**Inputs:** raw materials (0.3), crafted materials (Phase 3), occasionally a harvest or forage item, and optionally a
concept-specific gesture before work starts. *Example (Pasintabi):* a hold-to-ask-permission action at an overgrown
site, rewarded softly and never punished. Restoration never costs coins.

**Ledger card:** ghost image of the restored state, material icons with have/need fill and count, Deliver all / Deliver
chosen, stage indicator. Tapping a material icon briefly highlights where to get it nearby. Partial deliveries are kept.

**Payoff per completion:** one transformation + one Remember card (≤ 3 lines over a still from the renderer, CSS tint,
replayable from the Journal) + one Unlock (new path or area, seed or recipe, returning resident, a comfort such as
bag space, or an ambient change). Completing an area closes a chapter of the mystery and opens the next path.
*Example (Pasintabi):* the fog ring around the island thins with each completion (see WORLD.md).

## 6. Farming spec

**Tile states:** farmable ground → tilled dry → tilled wet → planted (stage 0–3, dry or wet) → ready → harvested
(back to tilled dry). Tilled soil does not revert or grow weeds in v1 (no chores).

**Growth:** a crop advances one stage per night **if watered that day**. Soil dries at dawn. Unwatered = paused,
never lost. 0.3 crops: *fast* (2 watered nights, seeds 10, sells 25) and, if the Should lands, *slow* (4 watered nights,
seeds 25, sells 80). All crops carry a season tag in data for later.

**Readable without colour** (each state has a shape, texture or motion cue as well as a colour):

| State | Colour cue | Non-colour cue |
|---|---|---|
| Dry soil | lighter | cracked-line texture, matte |
| Wet soil | darker | smooth texture + specular sheen + a few droplet glints |
| Growth stage | — | distinct silhouette height and leaf count per stage |
| Paused (unwatered) | — | slight droop; label reads "Thirsty: waiting for water" |
| Ready | — | taller silhouette, slow sparkle, gentle bob (static tick glyph under reduced motion) |

**Auto-tool on farm tiles:** ground + seeds held → till and plant in one action · tilled empty → plant if seeds held,
otherwise a hint · planted dry → water · ready → harvest · planted wet → label shows nights left. Never re-tills a crop.

## 7. Progression and unlock pacing (targets to verify in playtests)

| Window | Target |
|---|---|
| **First 30 min** (build 0.3) | Arrive, plant, sleep, see sprouts; first Repair + Remember at 15–20 min; first harvest, sell and replant by ~30 min. See §12. |
| **First week** (days 1–7, ~1–1.5 h) | Area 1: 3–4 projects (at least 1 Repair, 1 Rebuild, 1 that brings a resident back). A new verb, crop or area every 1–2 in-game days. Crafting unlocked by a restoration. |
| **First season** (days 1–14, ~3 h, later builds) | Area 1 complete → first mystery chapter closes; area 2 open; 6–8 projects restored; a community gathering as the capstone (concept-specific). |

Pacing rule: early, one completion every 1–2 in-game days; later, every 3–4. Unlocks prefer **new things to do**
(a verb, a place, a person) over bigger numbers.

## 8. Economy sketch

- One currency. Earned only through the sell box (pays out overnight, total shown on the wake card). Starting coins: 50.
- Spent on seeds (0.3); later on comforts and decoration. **Never** required for restoration, never a gate on the mystery.
- Coins appear in the bag, shop and sell box sheets, **not on the HUD**, so profit stays secondary to restoration.
- Raw materials sell cheaply (wood 2, stone 3) so selling them is possible but rarely wise.
- Balance target: a player who only farms is never stuck, and a player who never sells can still restore everything.

## 9. Input model: "point at the thing"

Gameplay systems receive **intents** only: `Move(dest|dir)`, `Target(entity|tile)`, `Act(target)`, `Repeat`,
`Inspect(target)`, `SelectSlot(n)`, `Zoom(step)`, `Menu(id)`, `Back`. Devices map into them (Architect owns the layer).
The target decides the verb; the held item matters only when it is valid on the target. The hotbar holds
**choices (seeds, items), never tools**.

| Intent | Mouse + keyboard | Touch |
|---|---|---|
| Move | WASD / arrows (screen-relative) or click ground (A* path) | Tap ground (A* path, ripple marker); press-and-drag on ground = follow finger; optional virtual stick (setting) |
| Target | Mouse hover; with keys, nearest valid thing in the facing arc within 1.5 m | Touch-down highlights the thing |
| Act | Click target (walks there) · E / Space on auto-target | Release on the same target (moved < 10 px) · Action button (bottom-right) |
| Repeat | Hold click / hold E | Hold on target (toggle mode in settings) |
| Inspect (0.3.1) | Right-click · F | Long-press 500 ms |
| Hotbar | 1–8, mouse wheel | Tap slot; swipe strip to page |
| Zoom (3 snapped steps) | + / −, Ctrl + wheel | Pinch; + / − buttons in settings |
| Menu / back | Esc, I, J, M | Menu button; Back on sheet; tap outside |

**Highlight before commit:** on PC hover is the highlight; on touch the highlight appears on touch-down and the act
commits on release. Spike S3 (week 3) tests this on friends' phones; if it fails, the fallback is virtual stick +
facing-tile action. **Camera:** fixed isometric, projection picked by Sensei after spike S1 (R-03), no rotation in
v1, 3 snapped zoom steps with a viewport-based default (about 10–12 tiles across the narrow axis), soft follow.
Occlusion per R-04 (player silhouette; dither-fade of occluders if S1 passes). Last-used input wins for glyphs.

## 10. HUD and screen inventory

**HUD** (minimal; the world carries the information):

| Element | Position | Shown | 0.3 |
|---|---|---|---|
| Clock pill (sun/moon arc, "Day 2 · 14:20") | top-left | always | yes |
| Save leaf | beside clock | while saving or on failure | yes |
| Menu button (48 px) | top-right | always | yes |
| Hotbar (seeds/items) | bottom-centre; PC auto-hides after 6 s idle | always | yes |
| Action button (64 px) | bottom-right, touch only | when a target is in range | yes |
| Pickup pills (stack of 3) | bottom-left | transient, `aria-live` | yes |
| World verb label | above target | on highlight | yes |
| **Never on HUD** | coins, quest tracker, minimap, energy bar | | |

**Screens:** Loading (island silhouette progress) · Title (Begin / Continue with save summary; "What's new" line) ·
Name sheet (one field) · Menu hub (Bag · Journal · Settings; Map later) · Ledger card · Seed stall · Sell box ·
Sleep sheet → Day-end page → Wake card · Remember card · Settings (text size, reduced motion, controls, graphics,
audio, save export/import) · Bug-report button + build stamp (in menu) · System cards (no WebGL, slow load, storage
blocked, save failed, low-fps "Light graphics?"). Later: workbench, chest, dialogue box, map, decoration mode.
**Sheet rule:** one primary action (filled), one ghost secondary; Esc / Back / tap-outside closes; opening any sheet
pauses the clock and dims, but keeps, the scene behind it.

## 11. Accessibility baseline

| Item | Rule | 0.3 |
|---|---|---|
| Text size | 100 / 125 / 150 / 175 %; body ≥ 16 CSS px on phone; all UI in the DOM overlay | proposed Must |
| Reduced motion | `prefers-reduced-motion` + toggle: no shake, flashes, bobbing; transformation becomes a crossfade | proposed Must |
| Contrast | HUD text on solid/blurred plates ≥ 4.5:1; UI elements ≥ 3:1; never text straight on the 3D scene | yes |
| Colour-blind | every state has a non-colour cue (§6); outlines differ by thickness/dash, not hue | yes |
| Touch / motor | targets ≥ 48 px (44 absolute minimum); no multi-touch required; hold can become toggle | yes / toggle 0.3.1 |
| Keyboard | whole game playable keyboard-only; visible focus rings; Esc closes top sheet | yes |
| Screen readers | menus and sheets are real DOM with roles (`dialog`, `tablist`), labelled icon buttons, `aria-live` toasts | yes |
| Time | clock pauses in all menus; nothing fails from lateness; Relaxed / Timeless pace | pause yes; pace later |
| Audio | every gameplay sound has a visual cue; captions for mystery sounds | when audio lands |
| Photosensitivity | no full-screen flashes | yes |

## 12. First 30 minutes: build 0.3 "First Harvest" (per R-08)

Persona: a friend opens the link from a group chat on a mid-range phone, at night, with ~10–15 minutes of
attention and no farming-sim experience. Secondary: a PC genre veteran who skips text and uses WASD.
Times assume a 10-min day; game time in brackets. Specific places and the first structure come from WORLD.md.

| Real time | Beat | What teaches / delights | Feeling |
|---|---|---|---|
| 0:00 | Load (~5 s on 4G target, R-05) → Title: **Begin** is the only button | No account, no permissions | curious |
| 0:15 | Name sheet, one pre-filled field | | light ownership |
| 0:30 [D1 15:00] | Arrival in golden light; 2-line letter card with one strange detail (skippable) | Mystery hook in the first minute | intrigued |
| 0:50 | Glowing footprints toward the home, visible on screen | Movement taught by doing; pulse after 8 s idle | oriented |
| 1:30 | Overgrowth blocks the door: tap it, pulled by hand, +Fibre | "Tap the thing" learned | competent |
| 2:15 | Chest inside: tools granted silently; seed pouch on a seeds-only hotbar | No tool switching, ever | delight |
| 3:00 [~16:30] | Pre-cleared 3×3 plot: tap = till + plant; tap again = water | Hold-to-repeat hint on tile 2 | capable |
| 5:00 [~17:30] | A ghost outline glows within sight of the plot: the first Repair. Tap → ledger card | Icons + fill; material icon highlights nearby trees/rocks | purpose |
| 5–8 [18:00+] | Gather a little; dusk, lanterns light near the home | Partial deliveries kept | flow |
| ~9:00 | Bed → Sleep sheet: "Today: planted 9 seeds. Tomorrow: sprouts." Save leaf | Natural stop point | warm closure |
| ~9:30 [D2 06:00] | Wake card: "Your seeds sprouted." Sprouts visible; soil dry again | Overnight change = reason to return | anticipation |
| 10–17 | Water, then gather the rest (e.g. ~8 wood + 4 stone, all within sight) | Costs tuned so this lands by ~17 min | flow |
| ~17:00 | Deliver → 4–6 s transformation → **Remember card** (still + ~3 lines; last line points at the mystery) | The game's identity, delivered | delight, wonder |
| ~18:30 | Unlock: a locked place or path now marked; one line hints at "what's next" | Ends on a question | hooked |
| ~21:00 | Water, sell surplus, sleep | Sell box payout shown tomorrow | calm |
| ~22:00 [D3 06:00] | Wake card: "Ready to harvest. You earned 24." Harvest pops with an arc | **First Harvest** | pride |
| 23–30 | Sell, buy seeds at the stall, replant; end-of-build card: "Thanks for playing 0.3" + Report a bug | The loop is complete | ownership |

**Alternate paths:** returning player sees **Continue · "Day 2 · Morning · <structure> restored"**; the veteran skips
cards (Esc), plays WASD + E, and the passive hints never block. Portrait is playable (one zoom step closer,
full-width sheets); landscape is tuned. **Edge paths:** no WebGL, slow load (Retry after 10 s), storage blocked
("Progress won't be kept in this mode": Play anyway), save failure (leaf warning, auto-retry), unreachable tap
(walk to nearest point, marker shakes), bag full (drops stay, glowing), stuck (Menu → Go home, free).
**Empty states are the instructions:** empty bag "Things you pick up go here"; empty Memories "Restore something to remember it".
**PT1 check questions:** Did you see the memory? What do you think happened here? When did you go to bed each day?

## 13. Open design questions for Sensei

1. **Stamina:** OK to ship 0.3 with none and decide at the week-6 gate from playtest evidence? (Recommend: yes.)
2. **Who finishes Rebuilds overnight:** unseen helpers, returning residents, or the island itself? Shapes the mystery's tone (World Designer proposes per concept).
3. **Coins off the HUD:** OK to make profit deliberately secondary? (Recommend: yes.)
4. **Day length:** start 0.3 at 10 min and tune from bedtime logs, or start at 12? (Recommend: 10.)
5. **Portrait:** playable but landscape-tuned in 0.3, or portrait-first? (Recommend: landscape-tuned.)
6. **Concept gesture:** should the chosen concept's signature action (e.g. Pasintabi's ask-permission hold) gate restoration, or only reward it? (Recommend: reward only.)
7. **Romance:** confirm "not planned".
8. **The Remember beat:** does each memory belong to one person of the island's past, or to the island itself?
