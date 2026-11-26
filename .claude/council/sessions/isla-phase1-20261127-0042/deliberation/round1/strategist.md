## Strategist Position — Isla MVP, Roadmap and Release Cadence

**Core recommendation:** Ship a shareable "walking skeleton" link by week 3 (tech test) and the first real friend playtest ("Isla 0.3 — First Harvest") at the end of Phase 2 by pulling a one-crop plant-water-harvest-sell loop forward into it. Everything else (fishing, animals, villagers, decor, seasons, mysteries) comes after friends have proven the core loop is fun on both PC and phone.

**Key argument:**
The owner's real goal is a working game friends can play to find bugs, then continuous improvement. That makes learning speed the main value metric, not feature count. A strict reading of the brief's phases would put the first fun, shareable build at the end of Phase 3 (~12 weeks in), which is too late for a solo part-time dev and risks motivation loss. The fix is to re-slice, not cut ambition. Phase 2 gets a deployed link in week 2-3 so friends can test phone controls, loading time and performance on real devices (the biggest unknowns with 3D in the browser, Draco-compressed assets and touch input). Phase 2 then ends with a thin but complete loop: walk, till, plant, water, sleep, harvest, sell, save. That is the smallest thing that is genuinely fun for 20-30 minutes, because it contains the core pleasure of the genre (a small daily investment that visibly pays off) plus one restoration beat (fix the dock) that sells the "forgotten island reborn" fantasy. Quality is non-negotiable inside that small scope: it has to feel good to move and interact, or friends will bounce regardless of features. The two Critical asset gaps (character, terrain) sit on the critical path and must be closed in weeks 1-3 using procedural approaches, because the shipped packs cover props but not the things the player stares at all day. Crops are also procedural (Critical gap). Defer AI-generated 3D characters until the procedural placeholder has proven the loop; do not block Phase 2 on art generation.

**Planning assumptions:** ONE student developer, ~10 focused hours/week (about 2 evenings plus a weekend block), with AI pair-programming help. Estimates are calendar weeks at that rate and carry roughly +25% contingency in the totals. If actual capacity is 15 h/week, scale durations by ~0.67; if 5 h/week, double them. Please validate with Sensei.

**Risks if ignored:**
- Building breadth before depth: a half-working farm, fishing, animals and decor all at once means no friend-ready build for months and a demotivated solo dev. Delivering the first link late is the top risk.
- Phone controls and 3D performance discovered late: if touch input, load time (Draco decode, asset size) or frame rate on mid-range phones only gets tested in Phase 5, the whole control and camera design could need rework.
- Art-gap stall: waiting for "proper" characters or crops blocks Phase 2. Placeholders in the same palette must ship first; polish replaces them later behind stable IDs in the asset manifest.
- Save format churn: if saves are not versioned from day one, every build wipes friends' progress and kills replay and feedback quality.

**Dependencies on other domains:**
- Architect: Vite + three.js (+ Draco) deploy to a static host with a build number; a versioned save schema with migrations; data-driven item/crop tables; input abstraction that treats touch and keyboard equally; a performance budget (target 30+ fps on a mid-range phone, first load under ~15 s on mobile data, curated asset subset, instancing).
- Asset Specialist: procedural character, terrain and crop spec (must be small and in-palette); asset manifest with scale factors and footprints; curated subset only for the MVP, not all 677 models.
- Game Designer: the exact 20-30 minute "first session" script (what the player does minute by minute, what the first mystery hook is) and tuning for a short day.
- Tester / Skeptic: smoke checklist per build, cross-device matrix (Chrome desktop, Android Chrome, iOS Safari), save-corruption cases.
- Artisan/Advocate: onboarding, first-minute UX and touch UI sizes; accessibility basics.

---

## Appendix A — MoSCoW (first friend playtest build "0.3 First Harvest" = end of Phase 2)

Effort in T-shirt sizes per the mvp-scoping skill (XS < 0.5d, S 0.5-1d, M 2-3d, L ~1wk, XL 2+wk), expressed in the single-dev context.

| System | MoSCoW (for 0.3) | Effort | Value | Quadrant | Scope in 0.3 / where it lands |
|---|---|---|---|---|---|
| Procedural terrain (grass, soil, sand, water, paths) | Must | L | High | Strategic Bet (critical path) | Small island (~40x40 tiles) with farm plot, beach, one path; tilled-soil state |
| Player character + movement + collision | Must | L | High | Strategic Bet (critical path) | Procedural rig-less character, walk/idle, 3-4 tool poses (simple); placeholder is fine |
| Fixed iso camera + PC and touch input | Must | M | High | Quick Win | WASD/click + virtual joystick/tap; one tap-to-interact action; 44px+ touch targets |
| Interaction + tool system | Must | M | High | Quick Win | Hoe, watering can, axe, pickaxe as items with a hotbar |
| Farming (till, plant, water, grow, harvest) | Must | L | High | Strategic Bet | 2 crops (fast + slow), 3-4 growth stages, procedural meshes |
| Day-night + day clock + sleep | Must | M | High | Quick Win | Short day (~10-12 min real), lighting tint, sleep to advance day |
| Inventory + items | Must | M | High | Quick Win | Hotbar + simple grid; data-driven item table |
| Gathering (wood, stone, fibre, forage) | Must | S | Medium | Quick Win | Chop trees, break rocks using the nature pack; feeds restoration |
| Restoration (Island Restoration core) | Must | M | High | Strategic Bet | 1 project: repair the dock/bridge with planks + bricks; visible before/after using construction props; unlocks a new area/shop item |
| Economy (sell box + one shop) | Must | S | High | Quick Win | Sell crops, buy seeds; fixed prices |
| Save/load (autosave on sleep, versioned) | Must | M | High | Quick Win | localStorage, schema version + migration stub, export/import save as text |
| Bug-report tool + build stamp | Must | S | High | Quick Win | Button + F8, auto-attaches version, save snapshot, log tail, screenshot |
| Error logging + smoke test | Must | S | Medium (enabler) | Enabler | Protects velocity; not skippable (blind-spot check) |
| Minimal onboarding | Must | S | High | Quick Win | 5 gentle hint cards; no tutorial system |
| Environmental storytelling (1 mystery hook) | Must (tiny) | S | High | Quick Win | One overgrown ruin with a note/journal fragment and a locked door, teasing the mystery; nothing more |
| Settings (volume, camera, left-handed UI, reset save) | Should | S | Medium | Fill-in | Volume + reset save + control toggle only |
| Audio (SFX + ambience + 1 music loop) | Should | M | Medium | Fill-in | 6-8 SFX and one loop; CC0 sourcing logged in DECISIONS.md. Silent build is acceptable for 0.3 only if slipping |
| Weather (rain only) | Could | S | Medium | Fill-in | Rain waters crops; first thing cut if tight |
| Seasons | Won't (0.3) -> Should in Phase 3 | L | High | Strategic Bet | Spring + Summer in Phase 3; Autumn in Phase 4; Winter (noel pack) in Phase 4/5 |
| Fishing | Won't (0.3) -> Phase 4 | M | Medium | Strategic Bet | Beach pack rods exist; fish need procedural meshes |
| Crafting | Won't (0.3) -> Phase 4 | L | High | Strategic Bet | Start with 5-8 recipes |
| Building / decorating (house) | Won't (0.3) -> Phase 4 (basic), 5+ (full) | XL | High | Strategic Bet | Decor is a long-term pillar but has an interior-asset gap |
| Animals / pets | Won't (0.3) -> Phase 4 (1 species) | L | Medium | Strategic Bet | Needs new assets (penguins only in shipped packs) |
| Villagers + quests + relationships | Won't (0.3) -> Phase 4 (2-3 NPCs) | XL | High | Strategic Bet | Needs character pipeline and dialogue tool first |
| Deep mysteries / multi-chapter plot | Won't (0.3) -> Phase 4-5 | XL | High | Strategic Bet | Chapter 1 in Phase 4 |
| Co-op multiplayer | Won't | XL | Medium | Avoid (for now) | Keep architecture clean only; no netcode work |
| Mod tools, level editor, achievements, leaderboards | Won't | L-XL | Low | Avoid | Not now list |

### Value-effort matrix (0.3)

```
 High Value |  STRATEGIC BETS (phase them)       |  QUICK WINS (do first)
            |  terrain, character, farming,      |  camera/input, tools, day clock,
            |  restoration project, seasons*     |  inventory, sell box, save/load,
            |  villagers*, crafting*             |  bug report, onboarding, 1 mystery hook
 -----------+------------------------------------+------------------------------------
 Low/Med    |  AVOID                             |  FILL-INS
 Value      |  co-op netcode, editors, full decor|  settings, rain, basic SFX, gathering
            |  system in 0.3                     |
            +------------------------------------+------------------------------------
               High effort  <------------------>  Low effort        (* = after 0.3)
```

### 0.3 MVP feature set and cut-line rationale

Above the cut line (all Must): terrain, character, camera/input (PC+touch), tools, farming (2 crops), day-night + sleep, inventory, gathering, one restoration project, sell/buy, versioned save/load, bug-report tool + build stamp, error logging/smoke test, onboarding hints, one mystery hook.
Total: about 11 L/M-class items + ~7 S items, around 55-65 dev hours, which fits Phase 2's 6 weeks at 10 h/wk.
Cut line test: "Can a friend play 20-30 minutes, feel the plant-wait-harvest reward, see the island change because of their actions, and want to come back for day 2?" Everything required for that is above the line; everything else fails the "would they still get value without it?" test.
Fun-proof criteria for 0.3: 3 of 5 friends reach day 3 unprompted; at least 1 asks "what's next?" or returns another day; median session over 15 min; no blocker bug in the first 10 minutes.

---

## Appendix B — Phased roadmap (owner's 5 phases, re-sliced for early playtests)

Assumption: 1 dev, ~10 h/week, AI help. "Wk" = cumulative calendar week. Buffer +25% at the end.

### Phase 2 — Playable Foundation + First Harvest (weeks 1-6, ~60 h)
- **Goal:** a deployed link where a friend can walk around a real 3D iso island and complete a small farm loop on PC or phone.
- **Deliverables by sub-milestone:**
  - Wk 1-3 "Walking skeleton" (**build 0.1/0.2**): Vite+TS repo, deploy pipeline and build stamp, asset manifest + curated subset + Draco loader, procedural terrain, procedural player character (closes both Critical gaps for the player and ground), iso camera, collision/footprints, keyboard + virtual joystick, props from nature/beach packs, day-night tint. Friends can open the link and run around.
  - Wk 4-5: interaction + tools + inventory/hotbar, tilled soil, crops (procedural meshes), gathering.
  - Wk 6: day clock + sleep, sell box + seed shop, dock restoration project, one mystery hook, versioned save/load, bug-report tool, onboarding hints. Tag **0.3 First Harvest**.
- **Playable/testable acceptance:** loads in <15 s on mid-range phone over 4G; 30+ fps desktop, 25+ fps mid-range phone; walk without clipping through trees/water; plant, water, sleep, harvest, sell, buy seeds; refresh page and the save restores; bug report reaches the owner with a screenshot and version; zero blockers in the smoke checklist.
- **Playtest checkpoints:**
  - **PT0 (end wk 3, 2-3 friends, 10 min):** controls, camera comfort, performance and loading on their real devices. Ask: did it load, can you move, any nausea or confusion with the camera, what device and browser?
  - **PT1 (end wk 6, 5-8 friends, 20-30 min):** the core loop. Ask: where did you get stuck, was it clear what to do, did you feel rewarded, session length, bugs, "would you play tomorrow?" (1-5), one thing you want next.
- **Effort:** 6 weeks (range 5-8).

### Phase 3 — Core Gameplay (weeks 7-12, ~60 h)
- **Goal:** the farming game becomes a real game: progression and a reason to return daily.
- **Deliverables:** 6-8 crops with seasonal rules (Spring + Summer), stamina/energy (gentle, no death), watering/growth rules, quality and selling price tuning, tool upgrades (2 tiers), 3 restoration projects (dock, bridge/path, a ruin building) that unlock areas, storage chests, a proper shop UI, rain weather, a basic tutorial/quest log, settings menu, first SFX + music loop, save migration working across builds. Replace placeholder crops/character art if time allows (stable IDs mean no code change).
- **Playable/testable acceptance:** a full 14-day (2 in-game weeks) run is completable with a clear progress curve; each restoration unlock changes the map visibly; no save loss across 3 consecutive builds; touch UI usable one-handed; a fresh player completes the tutorial unaided.
- **Playtest checkpoint PT2 (end wk 12, 8-10 friends, 45-60 min, one asynchronous "play over a weekend"):** pacing, grind feel, price/time balance, restoration motivation, whether the daily loop holds across days. Collect day-by-day notes and the first-hour retention.
- **Effort:** 6 weeks (range 5-8).

### Phase 4 — World Expansion (weeks 13-22, ~100 h)
- **Goal:** the island feels alive and mysterious; the second pillar (life sim) arrives.
- **Deliverables, in this order (each a separate build, drop the tail if behind):** (1) crafting, 5-8 recipes + workbench; (2) fishing (beach rods + procedural fish, 6-8 species); (3) 2-3 villagers with schedules, dialogue, gift likes and 3 quests each (needs character pipeline: AI-generated or CC0 base, decided before wk 13); (4) mystery chapter 1 (2 locations: overgrown ruin and cove, using dungeon and castle packs); (5) autumn season + first festival (casino/candy props); (6) one animal species (chickens or a pet) with simple care; (7) basic house interior decor (placement grid, ~20 items).
- **Playable/testable acceptance:** a 2-3 hour play session has variety (farm, fish, craft, talk, explore); every quest is completable and cannot be soft-locked (verified via a quest-state debug tool); villagers do not walk through walls; mystery chapter 1 gives a clear emotional beat and ending.
- **Playtest checkpoints:** PT3 after fishing+crafting (wk 16); PT4 after villagers+quests (wk 19: dialogue tone, cultural resonance, quest clarity, soft-locks); PT5 after mystery chapter + festival (wk 22: intrigue, pacing, "did you want to know more?").
- **Effort:** 10 weeks (range 8-14). Highest-variance phase because of assets (characters, animals, furniture) and content writing.

### Phase 5 — Polish and ongoing improvement (weeks 23-28, then continuous, ~60 h)
- **Goal:** the game feels handcrafted, stable and finished enough for a wider audience, and has a sustainable "keep improving" mode.
- **Deliverables:** character/crop art upgrade pass, animation polish, full audio pass, UI/UX pass (accessibility, text size, colour contrast), winter season (noel pack), performance optimisation (instancing, LODs, load time), localisation hooks (English + Filipino strings), save robustness and cloud/export backup, analytics/telemetry basics (opt-in), landing page and itch.io-style release page.
- **Playable/testable acceptance:** crash-free session rate >98%; 60 fps desktop and 30 fps mid-range phone; first-time-user test completes the first day without help; all known blocker/major bugs closed; content passes the cultural/accessibility review.
- **Playtest checkpoint PT6 (wk 26-28, 15-20 people, includes friends-of-friends):** open beta; fresh-eyes onboarding, device spread, long-session stability.
- **Effort:** 6 weeks to "1.0 candidate"; after that run 2-week content/fix cycles indefinitely (new festival, new villager, new area, QoL).

### Totals and critical path
- **Total to 1.0 candidate:** ~28 weeks (about 7 months) at 10 h/wk, plus ~25% contingency (~35 weeks). Dates are advisory; re-plan at each phase gate.
- **Critical path:** asset manifest + Draco loader -> procedural terrain -> procedural character + collision (**both Critical gaps closed by end of wk 3**) -> interaction/tool system -> crop system -> save schema (v1 fixed by wk 6 or migrations get expensive) -> restoration projects -> villager/character pipeline (decide by wk 12; blocks Phase 4 items 3-4) -> content (quests, mysteries).
- **Parallel work that can float:** audio sourcing, UI icons (auto-render from models), onboarding text, winter assets, changelog/landing page.
- **Decision gates:** G1 wk 3 (performance viable on phones? if not, reduce scene budget before adding features); G2 wk 6 (is the loop fun? if no, iterate on feel before Phase 3); G3 wk 12 (character pipeline choice and Phase 4 scope); G4 wk 22 (what makes 1.0).

---

## Appendix C — Release cadence, versioning, feedback flow

**Cadence**
- A numbered playtest build every **2 weeks** (matches the 10 h/week rhythm: ~20 h per build). Friday evening cut, weekend playtest, Monday triage. Hotfix builds any time for blockers.
- Before 0.3: informal "dev drops" (0.1, 0.2) to 2-3 friends only, no promises.
- Each build ships with a **player-facing changelog** (5-8 bullets: new, fixed, known issues) shown on the title screen and pinned in Discord, plus a "what to test this week" note of 3 specific asks. This focuses feedback and feeds `CHANGELOG.md`.
- Staging vs stable: keep a stable link for friends and a preview link per branch for the owner (static host preview deploys); never push an unplayed build to the stable link.

**Versioning**
- `0.<phase-slice>.<build>` while pre-1.0, e.g. `0.3.0 First Harvest`, `0.3.1` hotfix, `0.4.0` Phase 3 first build. Build stamp (version + git short hash + date) visible in the corner of the title screen and attached to every bug report.
- Save data has its own `saveVersion` integer and migration functions. Policy: saves are guaranteed to survive from 0.3 onward; if a break is unavoidable, announce it in the changelog and provide export/import of the save as text beforehand.
- Name builds (First Harvest, Mended Dock, ...): friends refer to them in feedback and it makes progress feel real.

**Feedback flow**
1. **In-game report (primary):** a small bug button + F8, optional text, auto-attached: version, device/browser, save snapshot, last ~50 log lines, screenshot, current day and position. Sent to a minimal serverless endpoint that writes to a table and mirrors into a private Discord channel (never expose a webhook URL in client code; Architect to confirm).
2. **Discord:** `#playtest-announcements` (build + what to test), `#bugs-and-feedback` (free talk), `#screenshots-and-clips` (morale; serves as marketing later).
3. **Short form (end of session, 5 questions):** device, minutes played, fun 1-5, where stuck/bored, one wish. Link shown after day 3 or on quit.
4. **Triage:** GitHub Issues with labels `blocker/major/minor/polish/idea`, milestone per build. Rule: blockers fixed before any new feature work; majors in the next build; ideas go to a parking-lot list, not straight into scope.
5. **Metrics (lightweight, opt-in):** session length, day reached, quit point, crash/error count. Use these to judge fun more than opinions.

---

## Appendix D — Scope-risk guardrails

**Cut triggers (apply automatically, no debate):**
- A phase passes **1.5x its estimate** -> cut all Could items, then Should items, before extending dates.
- A single feature passes **2x its T-shirt estimate** -> stop, split it, ship the smaller slice, move the rest to a later build.
- Two consecutive builds slip a Friday cut -> next build becomes a "stability only" build (no new features).
- Mid-range phone fps below target or load time over budget at any gate -> performance work preempts features (reduce scene budget first, features second).
- A playtest shows the core loop is not fun (fewer than 3 of 5 want to play again) -> freeze Phase N+1 scope and iterate on feel for one build.
- More than 3 open blocker bugs -> no new features until closed.

**Process guardrails:**
- WIP limit: one new system in progress at a time; each system ships behind a flag or data switch where practical.
- Every new system ships with: data in typed tables (not hard-coded), a save entry (versioned), a debug command, and a smoke test line. "Cut scope, not quality."
- Procedural/placeholder first: no feature waits for final art or audio; all art references go through the manifest ID, so it can be replaced later.
- Each new asset or dependency needs a reason in `DECISIONS.md` (per CLAUDE.md); creative-identity and major architecture changes go to Sensei with options.
- Reserve ~20% of each build for bug fixing and ~10% for tooling/tests (the enabling work I would otherwise undervalue).
- Re-score the backlog at each phase gate using RICE (hand off to impact-estimation if ties arise); do not add scope mid-build.

**"Not now" list (documented, not deleted):**
Co-op/multiplayer netcode; mod support/level editor; marriage/romance system and deep relationship trees; combat/dungeon crawling; procedural island generation; full 4-season weather simulation (beyond rain, later snow); large animal husbandry (several species, breeding); complex economy (market prices, trade routes); achievements/leaderboards; cloud accounts and login; mobile app store packaging; voice acting; custom character creator; excluded packs (cardboard, fall-guys, casino money/slots, vehicles/signs, power tools, siege weapons) except logged exceptions; in-game currency monetisation.

**Known blind spots in this plan (self-check):**
- I cut hard on content (one crop pair, one restoration, one mystery hook) but protected feel: movement, camera, touch controls and onboarding are Musts. If the Skeptic or Advocate show these need more time, take it from content, not polish.
- Tests, save versioning, error logging and the bug-report tool are low "user value" but are the engine of the owner's stated workflow (find bugs with friends), so they are in the MVP.
- Short-term speed shortcuts to watch: hard-coded crop logic, ad-hoc save fields, per-scene scaling of assets. Each would cost more than it saves; the data tables, manifest and save schema are the exceptions I will not trade away.
- Estimates assume a steady 10 h/week; a student schedule (exams, hackathons, org duties) will cause gaps. Plan buffer weeks around exam periods and treat builds as the unit, not calendar dates.
