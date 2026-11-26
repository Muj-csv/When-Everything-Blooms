# ROADMAP: When Everything Blooms (codename Isla)

Owner: Strategist. Status: Phase 1 draft for Sensei's approval. Binding inputs: `docs/brief/03-final-creative-direction.md` (Sensei), rulings-v2 (V-01 to V-11). Dates are advisory; the unit of progress is the build, not the calendar.

## 1. Planning assumptions
- One developer (Sensei), about **10 focused h/week** (2 evenings plus a weekend block), with AI pair-programming. Estimates are calendar weeks at that rate.
- Ranges carry about +25% contingency at the total. At 15 h/week multiply durations by 0.67; at 5 h/week by 2.
- Real-life gaps will happen. Plan buffer weeks (one is built into Phase 2); re-plan at each gate.
- Core systems stay content-agnostic. World content lives in `docs/design/WORLD.md`; Phase numbers here are the only phase numbers (other docs say "build" or region ID).
- Versioning: `0.<slice>.<build>`. Slice 1 = spikes/greybox, 2 = skeleton, 3 = First Harvest, 4 = core loop and first region, 5 = second region and story, 6 = polish. `1.0` = release after PT6.
- Region IDs (V-07): `hub`, `spring`, `summer-coast`, `autumn`, `winter`, `observatory`, `sanctuary`.

## 2. The honest scope picture
Sensei's full vision is 6 regions plus the hub, four seasons, 4-6 deep inhabitants, creatures, festivals and several jar types. At ~10 h/week that is roughly **70-85 weeks (about 16-20 months)**, not 30. The plan therefore ships a complete first story arc as 1.0 (Option A), then grows toward the full vision as content updates (Option B). Nothing built for A is thrown away by B. Sensei chooses A, B or C at G2 (see section 3).

| | Option A: 1.0 = first story arc | Option B: full vision (A plus updates) | Option C: compact full arc |
|---|---|---|---|
| Regions | `hub` + `spring` + `summer-coast`; `autumn`/`winter` visible as held edges | all 6 plus hub, each cycling 4 looks | `hub`, `spring`, `summer-coast`, `autumn` (+ Keeping set-piece), `winter` (+ Stargarret finale set-piece); released regions "anchored" (home look + hub tint) |
| Seasons released (V-02) | 2 (spring, summer) | 4 | 4 |
| Inhabitants | 3 core, full arcs | 5-6 | 4 full arcs (Wyn, Corwin, Pell, Fen) + Oswin simple |
| Creatures | 2 with behaviour | 5-6 | 4 simple (dewlings, puddlehops, hobblecrabs, hushbills); countowl/Gloam scripted only |
| Festivals | 1 | 4 | First Rain and Thousand Lanterns full; Keepsake Fair, Falling Stars light (one scene); Longest Bloom = ending |
| Weather jars | 3 types, max one new per build | 6-7 | 4 |
| Ending | "Part One": title only hinted | full ending, title lands | **full ending, title lands** |
| **Estimate** | **~33 wk, ~325 h (28-44)** | **A plus ~40 wk, ~400 h; total ~73 wk** | **~54 wk, ~535 h (range 46-68)**, i.e. A plus ~210 h |

Creative risk: A cannot deliver the "title lands" ending (S). **C cuts vs B:** per-region 4-season looks, a 5th/6th deep inhabitant (Oswin shallow), 2-3 creatures, 2 festivals reduced to one scene, jars 5-7, `observatory` and `sanctuary` as full regions, customisation, timeless mode, music expansion. C is the shortest path to the full ending; it assumes anchored regions and heavy reuse, so expect the high end of its range. Sensei decides.

## 3. Owner inputs on the critical path (Sensei must supply)
| Input | Needed by | Blocks |
|---|---|---|
| **S4 licence sources** (where each pack came from, licence text or URL) | week 1 | any link beyond a few trusted friends (V-09) |
| Character look pick from S2 screenshots | week 2 | G0 |
| Friend list for PT0/PT1 (3 then 5-8, with devices incl. one iPhone) | week 2 | playtests |
| Confirm or reject the V-02 season model ("the year grows back") | before wk 10 | Phase 3 design of `spring` landmark |
| **Choose Option A, B or C** | at G2 (wk 6-8) | Phase 3 onward |
| Sign-off on casino props (dice, cards, wheel) as festival props | before festival build | festival art |

Camera is decided (perspective diorama, V-08); S1 only measures it.

## 4. Phase map (Option A; B continues in section 10)
| Phase | Name | Weeks (cumulative) | Hours | Range |
|---|---|---|---|---|
| 1 | Discovery & Planning (now) | pre-week 1 | planning only | 1 week |
| 2 | Playable Foundation | 1-10 (0.3 at wk 6, communicated wk 6-8) | ~92 | 8-11 wk |
| 3 | Core Loop and `spring` | 11-16 | ~60 | 5-8 wk |
| 4 | `summer-coast` and the story | 17-27 | ~105 | 9-14 wk |
| 5 | Polish and Part One ending | 28-33 | ~65 | 5-8 wk |
| | **Total to 1.0 (Option A)** | **~33 wk** | ~325 h | **28-44 wk** |

```mermaid
gantt
    title Isla roadmap, Option A (advisory; start Mon 2026-11-30, 10 h/week)
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Phase 1
    Owner decisions, S4 sources     :done, p1, 2026-11-27, 3d
    section Phase 2
    Spikes S1-S4, G0 (may slip 1 wk) :crit, s, 2026-11-30, 14d
    0.2 Walking skeleton, PT0, G1   :crit, w, 2026-12-14, 7d
    0.3 First Harvest, PT1, G2      :crit, h, 2026-12-21, 21d
    0.3 slip window (jar, buffer)   :active, b, 2027-01-11, 14d
    0.3.1 First inhabitant, fixes   :t, 2027-01-25, 14d
    section Phase 3
    0.4.x Core loop, spring, PT2    :c, 2027-02-08, 42d
    section Phase 4
    0.5.x summer-coast, story PT3-5 :e, 2027-03-22, 77d
    section Phase 5
    0.6.x Polish, PT6, 1.0          :p, 2027-06-07, 42d
```

## 5. Gates and spikes
Gate G0 sits at the end of week 2, before any feature work. G0 **may slip one week** (V-10); the week-7 buffer absorbs it.
| Spike | What | Box | Pass bar | If it fails |
|---|---|---|---|---|
| **S1** render/perf | Full **80x64 greybox**, instanced props at planned density, **perspective** camera rig (orthographic only as emergency fallback), silhouette plus dither-fade occlusion, one shadow map, self-hosted Draco. Tap-accuracy test. iPhone Safari and a low-end Android. | **~16 h** | V-10: draw calls <=80 target (<=150 cap), <=150k tris, <=5 MB first download, ~5 s to playable on 4G (10 s hard cap); p95 frame time desktop <=16.7 ms, mid phone <=33 ms, low Android <=40 ms floor. Survives tab background (`webglcontextlost`, storage eviction). | Cut scene budget before any feature. Dither occlusion dropped first (silhouette only). Orthographic only if perspective fails. |
| **S2** character kit | Procedural rigid-part chibi, walk/idle/tool timings in data. Screenshots to Sensei. | ~6 h | Sensei approves the look; walk/idle/one tool read clearly at phone size. | CC0 rigged base, only after licence verified. |
| **S3** touch controls | Tap-to-move + A*, tile highlight before commit, one dummy act. Tested at PT0 with 3 friends, portrait and landscape. | ~3 h | At most 1 wrong-tile action per tester; nobody asks for help. | Virtual stick plus facing-tile action as default. |
| **S4** licence ledger | `LICENSES.md` entry per pack used; Sensei supplies sources. | ~2 h, no code | Every pack in the greybox and slice has a **verified** entry (source URL and licence), per TESTING. | Link stays friends-only until complete. |

- **G0 (end wk 2, may slip to wk 3):** S1, S2, S4 resolved and the character pick made. Otherwise week 3 is spike-only and PT0 slips one week.
- **G1 (end wk 3):** PT0: phone perf, load time, S3 touch. Fail means perf or touch work preempts features. **G1 is also the performance gate for the weather-jar prototype**: no budget headroom, no jar in 0.3.
- **G2 (end wk 6-8):** PT1: is the loop fun? Decides stamina (default none), Moonbean and jar status, 0.3.1 order, and **Option A, B or C**.
- **G3 (end wk 16):** PT2: pacing, inhabitant approach (character pipeline), Phase 4 scope.
- **G4 (end wk 27):** what makes 1.0; cut list for Phase 5.
- **G5 (wider audience, wk 30+):** `LICENSES.md` complete (every shipped pack verified) and Credits screen live. See section 11.

## 6. Phase 1: Discovery & Planning (now)
- **Goal:** the owner can approve a direction with options, costs and a first build plan. No production code (CLAUDE.md).
- **Deliverables:** `ROADMAP.md`, `GAME_DESIGN.md`, `ARCHITECTURE.md`, `docs/design/ART_DIRECTION.md`, `docs/design/WORLD.md`, `TESTING.md`, `LICENSES.md` template, `docs/research/REFERENCE_GAMES.md`, `DECISIONS.md`, `TASKS.md`.
- **Acceptance:** every doc exists and cross-references consistently; the V-02 season model and the Option A/B scope choice are listed as owner decisions with a recommendation (A first); each Phase 2 task has an owner, estimate and exit check.
- **Estimate:** about 1 week of owner review (range 1-2).

## 7. Phase 2: Playable Foundation (weeks 1-10)
- **Goal:** a deployed link where a friend plays a complete first session on PC or phone: arrive, till, plant, water, sleep, harvest, sell, restore one thing, find one memory.
- **Deliverables:** Vite + TS repo, static deploy with build stamp, asset manifest and curated subset, procedural terrain/character/crop, perspective camera rig, tap-to-move + WASD, auto-tool, day clock, save v1, restoration system, report button, smoke test.

### Builds
1. **0.1 Spike greybox (end wk 2):** S1-S4 outputs, internal only.
2. **0.2 Walking skeleton (end wk 3):** walk on terrain on phone and PC; tap-to-move; dummy tile act; build stamp. Private link to 2-3 friends.
3. **0.3 First Harvest (target wk 6, communicated as weeks 6-8):** contents below.
4. **0.3.1 (wk 8-10):** contents below.

### 0.3 First Harvest contents (V-04, Sensei's priority order)
| # | Item | Rank |
|---|---|---|
| 1 | **Polished miniature hub slice** (up to about 48x36 tiles) with at least one **held-region edge** visible (winter hedge line or autumn treeline: noel/nature props, tint, fog edge). Atmosphere from IslaMaterial, no required post-processing | Must |
| 2 | **Responsive movement and interaction:** tap-to-move, WASD, auto-tool | Must |
| 3 | **Farming loop with Turnip:** till, plant, water, sleep, harvest, sell box and seed stall; data-driven crop stages; Day 1 from 15:00; day length is data (start 10 min); no stamina; crops pause, never die | Must |
| 4 | **One meaningful restoration:** Repair (instant, with a transformation moment) ending in a Remember card; restoration never costs coins | Must |
| 5 | **One intriguing narrative discovery:** an object plus a memory (e.g. broken bell, preserved flower, unfinished letter) | Must |
| 6 | **Weather-jar prototype:** ONE jar type, ONE effect, local and temporary, at most one particle emitter inside the ambient budget (<=6 draws) | **Should, first in the cut order** |
| 7 | **Reliable saving and controls:** versioned IndexedDB save with export; autosave on sleep, on restoration completed, on area change; snapshot on hide; bug-report button, build stamp, onboarding hints, smoke test, text-size and reduced-motion toggles | Must |
| - | **Moonbean** (mystical crop tied to island conditions; must work without jars) | Should |
| - | SFX (6-8) plus one loop; settings sheet | Should |
| - | One purely ambient creature | Could |
| - | Talking villagers, crafting, festivals, creature behaviour, seasons cycling, rain beyond the jar, fishing, decoration, animals | Won't (0.3.1 or later) |
| - | Romance | Out of scope entirely |

- **Slice limits:** one hub slice; at most one new hero model; the rest of the island stays hidden behind colliders.
- **Cut order if behind at end of wk 5 (D-020, jar first):** (1) weather-jar prototype, (2) dither occlusion (silhouette only), (3) Moonbean, (4) audio, (5) the Remember card shrinks to an Inspect line. Never the transformation moment, the discovery object, or save versioning.
- **Effort:** Must items about 62 h (wk 6); jar about 6 h plus Moonbean about 4 h push 0.3 to wk 7-8. That is why 0.3 is communicated as weeks 6-8.

### 0.3.1 contents (about 20 h)
Static intro of the **first inhabitant** (4-6 lines, no schedule, a hook not a quest-giver), the jar prototype and Moonbean if cut from 0.3, full bug report (screenshot, log tail, save snapshot), PT1 majors first. A Rebuild with an overnight stage is a Could. Order is re-set at G2.

### Acceptance (functional and testable)
- Loads to playable in about 5 s on 4G (10 s hard cap); desktop p95 <=16.7 ms, mid phone p95 <=33 ms; first download <=5 MB.
- A new player completes arrive, till, plant, water, sleep, harvest, sell, buy seeds, Repair, Remember with no instructions beyond hints, and finds the discovery object.
- Reload or close the tab mid-day and the save restores; export then import gives an identical state (fixture test).
- Crops pause, never die; sleeping at any time works; clock pauses in menus and hidden tabs.
- Report button attaches version, device, log tail; smoke checklist passes on Chrome desktop, Android Chrome, iOS Safari.
- No excluded asset in the bundle; the ledger covers every shipped pack.

### Playtest checkpoints
- **PT0 (end wk 3, 2-3 friends, 10 min, own phones):** did it load, can you move where you meant, wrong-tile taps (count), any camera discomfort, device and browser.
- **PT1 (target wk 6-8, 5-8 friends, 20-30 min):** where did you get stuck, did the island feel like a place you want to look around, what do you think the object meant, would you play tomorrow (1-5), one thing you want next. Pass: 3 of 5 reach day 3, median session over 15 min, no blocker in the first 10 min.
- **PT1b (end of 0.3.1):** is the first inhabitant welcome; do PT1 bugs stay fixed.

### Phase 2 week-by-week
| Wk | Focus | Output | Gate |
|---|---|---|---|
| 1 | Repo, deploy by day 3, build stamp; S4 ledger; S1 greybox and first iPhone/Android run; S2 look options | Private live link, `LICENSES.md` v0 | |
| 2 | S1 occlusion, tap-accuracy, perspective rig; S2 animations; screenshots to Sensei | 0.1 internal | **G0** (may slip) |
| 3 | Procedural terrain; character; A* tap-to-move + WASD; zoom steps; dummy tile act (S3) | **0.2** | **PT0, G1** |
| 4 | Auto-tool table; inventory; Turnip (data stages); till/plant/water | Loop minus sell | internal |
| 5 | Day clock (15:00 start), sleep, sell box and seed stall; save v1; Repair board; held-region edge | Full loop | **cut check** |
| 6 | Transformation moment, Remember card, discovery object; hints; smoke test; report button | **0.3 (Must)** | **PT1, G2** |
| 7 | Slip window: jar prototype (if G1 allowed), Moonbean, G0 slip catch-up, fixes | 0.3 final | |
| 8-10 | 0.3.1; fix PT1 majors first | **0.3.1** | PT1b |

## 8. Phase 3: Core Loop and `spring` (weeks 11-16, 0.4.x)
- **Goal:** progression and a reason to return daily; the first region opens and the year starts to grow.
- **Deliverables:** crafting (workbench, about 8 recipes), tool upgrade tier 1, 3 crops (Turnip, Moonbean, one spring crop), 3 hub restorations including the **`spring` landmark restoration, which releases spring** into the hub calendar (V-02), `spring` region (distinct identity), jar type 2 (one new jar per build), storage chest, shop UI, settings, SFX and music loop, hint log, **inhabitant 1 act 1** (routine, personality, two relationship events), save migration tested across 3 builds. Stamina only if G2 evidence demands it.
- **Builds:** 0.4.0 crafting, crops (wk 12-13); 0.4.1 `spring` region and landmark, spring released, jar 2 (First Rain; lands with the release) (wk 14-15); 0.4.2 inhabitant 1 act 1, economy tuning, audio (wk 16).
- **Acceptance:** a 14-day run is completable; the landmark visibly changes the map and calendar; no save loss across 3 builds; one-handed touch UI works; no soft-lock in the restoration chain (state-machine debug tool).
- **PT2 (end wk 16, 8-10 friends, one weekend async, 45-60 min):** aimless or rushed days, pacing, restoration motivation, "do you want to know the inhabitant better". Pass: median reach day 5, majority want to continue.
- **Estimate:** 6 weeks (range 5-8), about 60 h.

## 9. Phase 4: `summer-coast` and the story (weeks 17-27, 0.5.x, Option A)
- **Goal:** the island feels alive and emotionally real; inhabitants arrive one at a time with full arcs; a second season is released.
- **Deliverables, in order (each its own build; drop from the tail when behind):**
  1. `summer-coast` region and its landmark (0.5.0, wk 19), visually distinct from `spring`.
  2. Inhabitant 2 (full arc, relationships with inhabitant 1) and creature 1 with behaviour and ecosystem purpose (0.5.1, wk 21).
  3. Summer released in the hub calendar, seasonal crops, jar type 3, inhabitant 3 (0.5.2, wk 24).
  4. Festival 1, tied to a released season and unlocked by recovery, not by the calendar alone; creature 2; Part One arc beat (0.5.3, wk 27). Festival 2 is a Could.
- **Acceptance:** each inhabitant has routine, relationships, a struggle and growth, and is not just a quest-giver or shop; no romance; every quest completes and cannot soft-lock; max 8 animated actors on screen; creatures need no combat; frame budget (V-10) still met; memory objects pay off earlier finds.
- **Playtests:** PT3 after `summer-coast` (wk 19); PT4 after inhabitants (wk 24: "do you care what happens to them?"); PT5 after festival and arc beat (wk 27).
- **Estimate:** 11 weeks (range 9-14), about 105 h. Highest variance: writing, character and creature art, region layout.

## 10. Phase 5 and beyond
### Phase 5: Polish and Part One ending (weeks 28-33, 0.6.x then 1.0)
- **Deliverables:** art pass (via stable manifest IDs), animation and audio pass, UI/UX and accessibility pass, performance work, save robustness, Part One ending scene, **Credits screen**, complete verified `LICENSES.md`, opt-in basic telemetry, release page.
- **Builds:** 0.6.0 art/audio (wk 30), 0.6.1 perf/accessibility/credits (wk 32), 0.9.0 release candidate (wk 33).
- **Acceptance:** crash-free sessions over 98%; mid-phone p95 <=33 ms; first-time player completes day 1 unaided; no open blocker or major bug; ledger and Credits complete (G5).
- **PT6 (wk 30-33, 15-20 people incl. friends of friends, unlisted):** fresh-eyes onboarding, device spread, long sessions. **Estimate:** 6 weeks (range 5-8), about 65 h.

### Option B: full vision as post-1.0 content updates (rough sizing, ~10 h/week)
Each update is one region plus its season, inhabitant(s), creature(s), festival and one jar type; one new system at a time. Update cycles replace the 2-week build rhythm with about 8-10 weeks each.
| Update | Content | Hours | Weeks |
|---|---|---|---|
| U1 | `autumn`, season 3, inhabitant 4, creature 3, festival 2, jar 4 | ~90 | 9 (range 8-12) |
| U2 | `sanctuary` (the Keeping), Gloam, re-shelving keeps, jar 5 | ~80 | 8 (7-11) |
| U3 | `winter`, season 4 (the year stops on its last day), inhabitant 5, festival 3, jar 6 | ~90 | 9 (8-12) |
| U4 | `observatory` (Stargarret), inhabitant 6, creatures 4-5, final festival, full ending (title lands) | ~80 | 8 (7-11) |
| Extras | character customisation, relaxed/timeless mode, music expansion | ~60 | 6 |
Total about 400 h, ~40 weeks (range 34-55). Order follows WORLD (autumn, Keeping, winter, Stargarret); there is no stop before U4, because winter's release leaves the year stopped on its last day until the Yearwheel turns.

## 11. Public link (V-09), critical path and dependencies
- **Public link:** the deployment is shareable by link, but Sensei first shares it with chosen friends only (PT0-PT5). The wider-audience step (posting publicly, friends of friends at PT6, any listing) requires G5: `LICENSES.md` complete with every shipped pack verified (source URL and licence) **and** the in-game Credits screen. The cardboard pack and the "fall-guys" name never ship. Until G5, a missing entry means the pack is removed from the build, not the gate bypassed.
- **Critical path:** S4 sources (owner) -> S1 greybox -> G0 -> terrain + character + A* (0.2) -> auto-tool + Turnip -> save schema v1 (fixed by wk 5) -> restoration system -> Remember card and discovery (0.3) -> crafting and `spring` landmark (Phase 3) -> inhabitant pipeline decision at G3 -> `summer-coast`, inhabitants, festival (Phase 4).
- **Parallel and floating:** SFX sourcing, UI icons, onboarding text, changelog, release page, glossary of invented terms.
- **Other roles:** Architect (manifest, save schema, deploy), Artisan (`IslaMaterial`, region identities), World Designer (inhabitant arcs, festival tie to seasons, Moonbean rule with Advocate), Advocate (hints, touch UI, jar design), Skeptic (smoke checklist, device matrix, ledger).

## 12. Release cadence and feedback flow
- **Cadence:** a numbered build every 2 weeks (about 20 h): Friday cut, weekend playtest, Monday triage. Blocker hotfixes any time. Never push an unplayed build to the stable link; use preview links for Sensei.
- **Each build ships with** a 5-8 bullet player changelog, 3 specific "test this week" asks, build stamp, and a `CHANGELOG.md` entry. **At most one new jar type and one new system per build.**
- **Saves** survive from 0.3 on; if a break is unavoidable, announce it and provide export first.
- **Feedback flow:** in-game report button (0.3: build stamp + pre-filled form link; 0.3.1: screenshot, log tail, save snapshot); Discord channels for announcements, bugs, screenshots; a 5-question form after day 3; GitHub Issues labelled blocker/major/minor/polish/idea; opt-in metrics: session length, day reached, bedtime hour, quit point, errors.

## 13. Cut triggers (automatic, no debate)
- Phase passes 1.5x its estimate: cut Could, then Should, before extending dates. Content (regions, inhabitants) is cut by count, never quality: a smaller arc done well beats a larger one done thinly.
- A feature passes 2x its estimate: stop, split, ship the smaller slice.
- Two builds in a row miss the Friday cut: next build is stability only.
- Phone fps or load time over budget at any gate: performance preempts features; jars and ambient effects go first.
- PT shows fewer than 3 of 5 want to play again: freeze next-phase scope and iterate on feel for one build.
- More than 3 open blockers: no new features.
- WIP limit: one new system at a time. Every system ships with typed data tables, a versioned save entry, a debug command and a smoke-test line. Reserve about 20% of each build for bugs and 10% for tooling and tests.

## 14. Do-not-build list (until a gate moves it)
Romance (out of scope per Sensei; friendship only); combat and dungeons (not a priority; creatures need none); character customisation (fixed look and a player-chosen name until post-1.0 extras); co-op netcode; level editor or mod support; procedural island generation; global or full weather simulation (jars stay local and temporary); more than one new jar type per build; multi-species breeding; complex economy; achievements and leaderboards; accounts and cloud login; app-store packaging; voice acting; excluded packs and any asset with an unverified licence in a public build; monetisation.

## 15. Risks to this plan
- Scope: the full vision is about 2.5x Option A. Mitigation: Sensei chooses at G2; B is staged as updates.
- 0.3 has about zero slack at 62 h of Must; hence the cut order and the 6-8 week message.
- G0 packs about 28 h (S1 is now ~16 h) into two weeks; a one-week slip is expected and budgeted in wk 7.
- Writing and art for deep inhabitants and creatures are the highest-variance work; Phase 4 drops from the tail.
- Foundation work (tests, save, spikes) delivers no visible value; it is protected because it keeps friends' progress safe.
