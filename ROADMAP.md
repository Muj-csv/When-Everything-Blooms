# ROADMAP: When Everything Blooms (codename Isla)

Owner: Strategist. Status: Phase 1, re-based on rulings-v4 (D11: **Option C is the plan**). Binding inputs: `docs/brief/03-final-creative-direction.md` (Sensei), rulings-v2 (V-01 to V-11), rulings-v4 (D2-D12, O1-O6). Dates are advisory; the unit of progress is the build, not the calendar.

## What happens next (start Mon 2026-11-30)
**Week 1 (Nov 30 - Dec 6), about 10 h.**
1. Repo + Vite/TS, static deploy with build stamp by Wed (private link). Commit `LICENSES.md` v0.
2. **Sensei sends the first six pack sources and licences (D1).** I record them in the ledger; any pack without a verified entry is out of the build.
3. S1 greybox: 80x64 terrain, instanced props, perspective rig. **Render screenshots at 20/25/30 deg FOV** (default stays 22 deg). First run on an iPhone and a low-end Android.
4. S2 start: part kit, walk/idle, and the **expression set** (open, closed, happy arc, wide, wet eyes; 3 posture poses; head tilt).
5. Optional, 10 minutes: claim the "Moonbean" name/handle (needed only before the public link).

**Week 2 (Dec 7 - Dec 13), about 10 h.**
1. **Sensei picks the FOV from the three screenshots (D4)** by Wed; lock the rig.
2. S1: dither-fade occlusion, tap-accuracy test, draw-call and frame-time numbers on both phones.
3. S2: tool timing, plus **one two-character Moment staging test** (C6). Screenshots to Sensei; **Sensei picks the look (D2)** by Fri.
4. **Sensei sends the PT0 list (D3):** 3 friends, one with an iPhone.
5. **G0 on Sun Dec 13** (S1, S2, S4 resolved). Spike load is now about 31 h (S1 17, S2 9, S4 2, repo 3) against 20 h, so a one-week slip is the expected case, not the risk case.

## 1. Planning assumptions
- One developer (Sensei), about **10 focused h/week** (2 evenings plus a weekend block), with AI pair-programming. Estimates are calendar weeks at that rate. Week n starts 2026-11-30 plus 7(n-1) days.
- Ranges carry about +25% contingency at the total. At 15 h/week multiply durations by 0.67; at 5 h/week by 2.
- Real-life gaps will happen. Buffer weeks exist in Phases 2 and 5; re-plan at each gate.
- Core systems stay content-agnostic. World content lives in `docs/design/WORLD.md`; Phase numbers here are the only phase numbers (other docs say "build" or region ID).
- Versioning: `0.<slice>.<build>`. Slice 1 = spikes/greybox, 2 = skeleton, 3 = First Harvest, 4 = core loop and first region, 5 = second region and story, 6 = polish. **Part One** is a milestone release (`0.9`/Part One, wk 33); `1.0` = the full arc (wk 54).
- Region IDs (V-07): `hub`, `spring`, `summer-coast`, `autumn`, `winter`, `observatory`, `sanctuary`.

## 2. Scope: Option C is the plan (D11)
The full vision is about 70-85 weeks at 10 h/week. Sensei chose **Option C, the compact full arc (~54 weeks, range 46-68)**. Option A is not a separate product; it is the first milestone of C. Option B's extras become post-1.0 updates.

| | Part One (A, milestone at wk 33) | **1.0 = Option C (the plan)** | Post-1.0 (B extras) |
|---|---|---|---|
| Regions | `hub`, `spring`, `summer-coast`; `autumn`/`winter` visible as held edges | adds `autumn` (+ Keeping set-piece) and `winter` (+ Stargarret finale set-piece); released regions anchored (home look + hub tint) | `observatory`/`sanctuary` as full regions, per-region 4-season looks |
| Seasons released (V-02) | 2 | 4 (ceiling D5: tint + 3-5 prop swaps, never re-authored sets) | full cycling |
| Inhabitants | Wyn, Corwin, Pell (deep arcs) | adds Fen (deep) and Oswin (routine + four beats) | 5th/6th deep inhabitant |
| Creatures | 2 with behaviour | 4 simple; countowl/Gloam scripted only | 5-6 |
| Festivals | 1 | First Rain and Thousand Lanterns full; Keepsake Fair, Falling Stars light; Longest Bloom = ending | full versions |
| Jars | 3 types | 4 | 6-7 |
| Ending | **Ends on the title's first turn**: Tamsin's letter with "I'll go when everything blooms" (clue 9), placed by World Designer | **full ending, title lands** | customisation, timeless mode, music expansion |
| Estimate | **~33 wk, ~330 h (28-44)** | **~54 wk, ~535 h (46-68)** | ~200 h, 20+ wk of updates |

C assumes anchored regions and heavy reuse, so plan for the high half of its range. The six opportunities add about 31 h to Phase 2 (section 7); that is paid for by the existing contingency, which means the **low end (46 wk) is no longer realistic**.

## 3. Owner inputs (Sensei)
| Input | Status | Needed by | Blocks |
|---|---|---|---|
| **D1 licence source + licence per pack** | **OPEN** (first six in week 1) | wk 1 | any link beyond trusted friends (V-09) |
| **D3 playtester list** (3, then 5-8, incl. an iPhone) | **OPEN** | wk 2 | PT0, PT1 |
| **Name/handle claim for "Moonbean"** (D12) | OPEN, small | before the public link (G5) | public listing |
| D2 character look | Decided how: Sensei picks from S2 screenshots (incl. expression set) | S2, wk 2 (by Dec 11) | G0 |
| D4 camera FOV | Decided how: Sensei picks from S1 20/25/30 screenshots; default 22 deg | S1, wk 2 (by Dec 9) | rig lock |
| D5 season, D6 tone, D7 jar, D9 cast, D10 finale, D11 scope (C), D12 name | **DONE** (rulings-v4) | - | - |
| Casino props as festival props (dice, cards, wheel) | open, low urgency | before festival build | festival art |

## 4. Phase map (Option C; Part One marked)
| Phase | Name | Weeks | Hours | Range |
|---|---|---|---|---|
| 1 | Discovery & Planning (now) | pre-wk 1 | planning | 1 wk |
| 2 | Playable Foundation (0.3 communicated wk 8-9) | 1-11 | ~118 | 10-13 wk |
| 3 | Core Loop and `spring` | 12-17 | ~60 | 5-8 wk |
| 4 | `summer-coast` and the story | 18-28 | ~105 | 9-14 wk |
| 5 | Polish and **Part One release** | 29-33 | ~45 | 4-7 wk |
| | **Milestone: Part One (Mon Jul 19 2027 cut)** | **33** | **~330 h** | 28-44 wk |
| 6 | `autumn` + the Keeping | 34-41 | ~80 | 7-11 wk |
| 7 | `winter` + Stargarret finale + full ending | 42-50 | ~85 | 8-12 wk |
| 8 | Final polish, credits, 1.0 | 51-54 | ~40 | 3-6 wk |
| | **Total to 1.0 (Option C)** | **~54 wk** | **~535 h** | **46-68 wk** |

```mermaid
gantt
    title Isla roadmap, Option C (advisory; start Mon 2026-11-30, 10 h/week)
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Phase 1
    Owner decisions, S4 sources      :done, p1, 2026-11-27, 3d
    section Phase 2
    Spikes S1-S4, G0 (may slip 1 wk) :crit, s, 2026-11-30, 14d
    0.2 Walking skeleton, PT0, G1    :crit, w, 2026-12-14, 7d
    0.3 First Harvest, PT1, G2       :crit, h, 2026-12-21, 35d
    0.3 slip window (Should items)   :active, b, 2027-01-25, 7d
    0.3.1 Inhabitant, Keep a moment  :t, 2027-02-01, 14d
    section Phase 3
    0.4.x Core loop, spring, PT2     :c, 2027-02-15, 42d
    section Phase 4
    0.5.x summer-coast, story PT3-5  :e, 2027-03-29, 77d
    section Phase 5
    0.6.x Polish, PT6                :p, 2027-06-14, 35d
    PART ONE release (wk 33)         :milestone, crit, po, 2027-07-19, 0d
    section Phase 6-8 (C)
    autumn + the Keeping             :a6, 2027-07-19, 56d
    winter + Stargarret + ending     :a7, 2027-09-13, 63d
    Final polish, 1.0 (wk 54)        :crit, a8, 2027-11-15, 28d
```

## 5. Gates and spikes
Gate G0 sits at the end of week 2, before any feature work. G0 **may slip one week** (V-10); the 0.3 slip window absorbs it.
| Spike | What | Box | Pass bar | If it fails |
|---|---|---|---|---|
| **S1** render/perf | Full **80x64 greybox**, instanced props at planned density, **perspective** rig (orthographic only as emergency), silhouette plus dither-fade occlusion, one shadow map, self-hosted Draco. Tap-accuracy test. **Screenshots at 20/25/30 deg FOV** for Sensei's D4 pick. iPhone Safari and a low-end Android. | **~17 h** | V-10: draw calls <=80 target (<=150 cap), <=150k tris, <=5 MB first download, ~5 s to playable on 4G (10 s cap); p95 frame time desktop <=16.7 ms, mid phone <=33 ms, low Android <=40 ms. Survives tab background (`webglcontextlost`, storage eviction). | Cut scene budget before any feature. Dither occlusion dropped first. Orthographic only if perspective fails. |
| **S2** character kit | Procedural rigid-part chibi, walk/idle/tool timings in data. **Expression set** (eye-shape swaps: open, closed, happy arc, wide, wet; 3 posture poses; head tilt) and **one two-character Moment staging test**. Screenshots to Sensei. | **~9 h** (was 6) | Sensei approves the look; walk/idle/one tool and each expression read at phone size; two characters stage legibly. | CC0 rigged base, only after licence verified. |
| **S3** touch controls | Tap-to-move + A*, tile highlight before commit, one dummy act. Tested at PT0 with 3 friends, portrait and landscape. | ~3 h | At most 1 wrong-tile action per tester; nobody asks for help. | Virtual stick plus facing-tile action. |
| **S4** licence ledger | `LICENSES.md` entry per pack; Sensei supplies sources. | ~2 h | Every pack in the greybox and slice has a **verified** entry (URL + licence). | Link stays friends-only. |

- **G0 (end wk 2, may slip to wk 3):** S1, S2, S4 resolved, FOV and look picked. Otherwise week 3 is spike-only and PT0 slips one week.
- **G1 (end wk 3):** PT0: phone perf, load time, S3 touch. Fail means perf or touch work preempts features. **G1 also gates the jar**: no budget headroom, no tint-only jar in 0.3, and the held pocket's particles drop to a static decal.
- **G2 (end wk 8-9):** PT1: is the loop fun? Decides stamina (default none), Moonbean and jar status, 0.3.1 order. The scope choice is already made (C).
- **G3 (end wk 17):** PT2: pacing, inhabitant pipeline, Phase 4 scope.
- **G4 (end wk 28):** what makes Part One; cut list for Phase 5.
- **G5 (end wk 33, Part One):** `LICENSES.md` complete, Credits live, name/handle claimed. Opens the wider audience (section 11).
- **G6 (end wk 41):** `autumn` and the Keeping done; decides whether `winter` keeps all its set-piece beats.
- **G7 (end wk 50):** full ending content-complete; wk 51-54 is polish only.

## 6. Phase 1: Discovery & Planning (now)
- **Goal:** the owner approves a direction and a first build plan; no production code (CLAUDE.md). **Deliverables:** `ROADMAP.md`, `GAME_DESIGN.md`, `ARCHITECTURE.md`, `ART_DIRECTION.md`, `WORLD.md`, `TESTING.md`, `LICENSES.md` template, `REFERENCE_GAMES.md`, `DECISIONS.md`, `TASKS.md`. **Acceptance:** all exist, cross-reference, reflect rulings-v4; each Phase 2 task has an owner, estimate and exit check.

## 7. Phase 2: Playable Foundation (weeks 1-11)
- **Goal:** a deployed link where a friend plays a complete first session on PC or phone: arrive, till, plant, water, sleep, harvest, sell, restore one thing, find one memory, step into one held moment.
- **Deliverables:** Vite + TS repo, static deploy with build stamp, asset manifest, procedural terrain/character/crop, perspective rig, tap-to-move + WASD, auto-tool, day clock, save v1 (carries the Almanac log), restoration system, report button, smoke test.

**Builds:** 0.1 spike greybox (end wk 2, internal); 0.2 walking skeleton (end wk 3, private link to 2-3 friends); **0.3 First Harvest (communicated wk 8-9; was wk 6-8)**; 0.3.1 (wk 9-11).

### 0.3 First Harvest contents (V-04 order plus rulings-v4)
| # | Item | Rank | Est. h |
|---|---|---|---|
| 1 | **Polished miniature hub slice** (up to ~48x36 tiles) with a **held-region edge** (winter hedge line). Natural frost beds only **2 tiles** (D7). IslaMaterial atmosphere | Must | in base 62 |
| 2 | Responsive movement: tap-to-move, WASD, auto-tool | Must | in base |
| 3 | Farming loop with Turnip: till, plant, water, sleep, harvest, sell, seed stall; data-driven stages; Day 1 from 15:00; day length is data; no stamina; crops pause, never die | Must | in base |
| 4 | One restoration: Repair with a transformation moment, ending in a Remember card; never costs coins | Must | in base |
| 5 | One narrative discovery (object + memory; the unfinished letter / keepday) incl. the plain "a keepday holds no awareness" line (D6b) | Must | in base |
| 6 | Reliable saving and controls: versioned IndexedDB save + export, autosave, snapshot on hide, report button, hints, smoke test, text-size and reduced-motion | Must | in base (~62 total) |
| 7 | **O1 Held pocket:** rime-line admits 3-4 tiles into Stillwick's held moment (wind 15%, hanging snowflakes, muffled steps, clock pill "-:-", sim time runs, icicle fill spot inside, no farming, free exit) | Must-lite | ~5 |
| 8 | **O2 Footprints:** one decal set, a fresh trail each dawn village path to hedge and back, ending at the keep / empty hollow; no text | Must-lite | ~3 |
| 9 | **O3 Telltale compass (0.3 part):** data-driven vane, points uphill at the Stargarret (clue 2); "next held moment" targeting arrives in later builds | Must-lite | ~3 |
| 10 | **O6 Hold-to-let-go gesture:** ~0.8 s hold with progress ring; distinct from tap and from hold-to-repeat (farm tiles only); used for jar uncorking now, wendmills and finale later | Must-lite | ~3 |
| 11 | **O4 Almanac logging:** auto-log the player's real firsts with day numbers (~20 milestone types) in save schema 1. **Journal page = Should** | logging Must-lite, page Should | ~2 + ~3 |
| 12 | **Tint-only jar** (no emitter; was a 6 h prototype) | Should | ~3 |
| 13 | **Moonbean** (must work without jars) | Should | ~4 |
| 14 | SFX (6-8) plus one loop; settings sheet | Should | ~5 |
| 15 | **O5 Keep a moment:** "Bottle this view" | Could in 0.3 (planned 0.3.1) | 0 in 0.3 |
| - | One ambient creature (Could). Won't: villagers talking, crafting, festivals, creature behaviour, season cycling, fishing, decoration, animals. Romance: out of scope | - | - |

- **Slice limits:** one hub slice; at most one new hero model; the rest of the island stays behind colliders. The held pocket reuses the held-edge props and existing particles budget; the jar emitter is gone, so ambient stays at <=6 draws.
- **Hour check (honest):** base Must ~62 h; Must-lite adds ~16 h (O1 5, O2 3, O3 3, O6 3, O4 log 2) = **~78 h**; Should adds ~15 h (jar tint 3, Moonbean 4, Almanac page 3, audio 5) = **~93 h total**. At 10 h/week that is wk 9.3, **it does not fit the old wk 6-8**. The cut order frees ~12-15 h, which is why this is "wk 8-9" and not "wk 6-8".
- **Cut order if behind at end of wk 6 (D7, in this sequence):** (1) dither occlusion to silhouette only (~4 h), (2) second crop polish (~3 h), (3) audio (~5 h), (4) jar emitter (already gone; **the 3 h tint-only jar stays**), (5) Remember card shrinks to an Inspect line (~3 h). After 1-3 the total is ~81 h (end wk 8); after all, ~78 h. Never cut the transformation moment, the discovery object, or save versioning. If still behind after the cut order: Almanac page, then Moonbean, move to 0.3.1 before touching O1-O3 or O6.
- **Effort summary:** Must-lite ~78 h lands wk 8 (Jan 24); the Should items fill the wk 9 slip window (Jan 25-31). Tell Sensei and testers "weeks 8-9".

### 0.3.1 contents (about 25 h; was 20)
Static intro of the **first inhabitant** (4-6 lines, a hook, not a quest-giver), **O5 Keep a moment** (~5 h: HUD hides, frame gets title + "Brimble" + day, PNG saved locally via toBlob, postcard on the cottage shelf (max 12), Web Share when available, nothing uploaded), anything cut from 0.3 (Almanac page, Moonbean, audio), full bug report (screenshot, log tail, save snapshot), PT1 majors first. Order re-set at G2.

### Acceptance (functional and testable)
- Loads to playable in about 5 s on 4G (10 s cap); desktop p95 <=16.7 ms, mid phone <=33 ms; first download <=5 MB.
- A new player completes arrive, till, plant, water, sleep, harvest, sell, Repair, Remember with no instructions beyond hints, finds the discovery object, and can walk into and out of the held pocket without help.
- Reload mid-day restores the save; export then import gives an identical state, Almanac log included (fixture test).
- Crops pause, never die; clock pauses in menus and hidden tabs; the pocket clock pill does not stop sim time.
- Hold-to-let-go never fires on a plain tap or on hold-to-repeat (touch test, 3 devices).
- No excluded asset in the bundle; the ledger covers every shipped pack.

### Playtest checkpoints
- **PT0 (end wk 3, 2-3 friends, 10 min):** did it load, can you move where you meant, wrong-tile taps, camera discomfort, device and browser.
- **PT1 (target wk 8-9, 5-8 friends, 20-30 min):** stuck points, did the island feel like a place, what did the object mean, what did you make of the footprints and the frozen pocket, would you play tomorrow (1-5). The brief carries the gentle "themes of loss" line (D6d). Pass: 3 of 5 reach day 3, median session over 15 min, no blocker in the first 10 min.
- **PT1b (end of 0.3.1):** is the first inhabitant welcome; do PT1 bugs stay fixed.

### Phase 2 week-by-week
| Wk | Focus | Output | Gate |
|---|---|---|---|
| 1 | Repo, deploy, stamp; S4 ledger; S1 greybox + 20/25/30 shots; S2 kit + expressions | Private link, `LICENSES.md` v0 | |
| 2 | S1 occlusion, tap accuracy, rig lock; S2 animation + staging test; picks | 0.1 internal | **G0** (may slip) |
| 3 | Terrain; character; A* + WASD; dummy tile act (S3) | **0.2** | **PT0, G1** |
| 4 | Auto-tool; inventory; Turnip; till/plant/water | Loop minus sell | internal |
| 5 | Day clock, sleep, sell box, stall; save v1 + Almanac log; Repair board | Full loop | |
| 6 | Transformation moment, Remember card, discovery; hints; **cut check (hours vs 60)** | Loop complete | cut check |
| 7 | O6 gesture, O3 vane, O2 footprints; smoke test, report button | Must core | |
| 8 | O1 held pocket, polish | **0.3 (Must-lite)** | **PT1** |
| 9 | Slip window: Should items, G0 catch-up | 0.3 final | **G2** |
| 10-11 | 0.3.1, O5, PT1 majors first | **0.3.1** | PT1b |

## 8. Phase 3: Core Loop and `spring` (weeks 12-17, 0.4.x)
- **Goal:** progression and a reason to return daily; the first region opens and the year starts to grow.
- **Deliverables:** crafting (about 8 recipes), tool tier 1, 3 crops, 3 hub restorations incl. the **`spring` landmark, which releases spring** into the hub calendar (V-02), `spring` region, jar type 2 (First Rain), storage chest, shop UI, SFX and music loop, hint log, **inhabitant 1 act 1**, save migration tested across 3 builds, Telltale retargets after a release (O3). Stamina only if G2 demands.
- **Builds:** 0.4.0 crafting, crops (wk 13-14); 0.4.1 `spring`, landmark, jar 2 (wk 15-16); 0.4.2 inhabitant 1 act 1, economy, audio (wk 17).
- **Acceptance:** a 14-day run is completable; the landmark changes map and calendar; no save loss across 3 builds; one-handed touch; no soft-lock. **PT2 (end wk 17, 8-10 friends):** pass is median reach day 5, majority want to continue. **Estimate:** 6 wk (5-8), ~60 h.

## 9. Phase 4: `summer-coast` and the story (weeks 18-28, 0.5.x)
- **Goal:** the island feels alive and emotionally real; inhabitants arrive one at a time with full arcs; a second season is released.
- **Deliverables, in order (each its own build; drop from the tail when behind):**
  1. `summer-coast` and its landmark (0.5.0, wk 20), distinct from `spring`.
  2. Inhabitant 2 with relationships and creature 1 (0.5.1, wk 22). Wyn walks the footprint trail at night (O2 payoff).
  3. Summer released, seasonal crops, jar 3, inhabitant 3 (0.5.2, wk 25); Rowan's letters to Pell stuck in the held mailbag (D6c).
  4. Festival 1, creature 2, **Tamsin's letter with "I'll go when everything blooms" (clue 9, ~3 h, World Designer places it)** and the Part One arc beat (0.5.3, wk 28). Festival 2 is a Could.
- **Acceptance:** each inhabitant has routine, relationships, a struggle and growth; no romance; every quest completes without soft-lock; max 8 animated actors; V-10 budgets hold; memory objects pay off earlier finds; Tamsin's going reads as her own stated wish (D6a).
- **Playtests:** PT3 after `summer-coast` (wk 20); PT4 after inhabitants (wk 25); PT5 after festival and letter (wk 28). **Estimate:** 11 wk (9-14), ~105 h. Highest variance.

## 10. Phase 5 to 8: Part One, then the rest of C
### Phase 5: Polish and Part One release (weeks 29-33)
- **Deliverables:** art pass, animation and audio pass, UI/UX and accessibility pass, performance, save robustness, the Part One ending scene (ends on the title's first turn), **Credits screen**, complete verified `LICENSES.md`, opt-in telemetry, release page, Almanac page if still open.
- **Builds:** 0.6.0 (wk 31), 0.6.1 perf/accessibility/credits (wk 32), **Part One release (wk 33, Jul 19 2027)**. Lighter than the old 1.0 pass because a second polish pass follows in Phase 8.
- **Acceptance:** crash-free over 98%; mid-phone p95 <=33 ms; day 1 unaided; no open blocker; ledger and Credits complete (G5). **PT6 (wk 30-33, 15-20 people, unlisted).** **Estimate:** 5 wk (4-7), ~45 h.

### Phase 6: `autumn` + the Keeping (weeks 34-41, ~80 h, range 7-11 wk)
`autumn` region and landmark, season 3 (tint + 3-5 prop swaps on released regions), Fen's arc (deep), creature 3, jar 4, the Keeping set-piece (re-shelving keeps), unkeeping wendmills with the hold gesture (O6), Oswin's routine and four beats. PT7 at wk 41, G6.

### Phase 7: `winter` + Stargarret + full ending (weeks 42-50, ~85 h, range 8-12 wk)
`winter` released (the year stops on its last day until the Yearwheel turns, so there is no stop between autumn and the end once winter starts), Stillwick opened last (D10), the Stargarret set-piece, creature 4, Keepsake Fair and Falling Stars light, Longest Bloom as the ending, Telltale returns to the Stargarret for good (O3), final Remember card quoting 2-3 of the player's Almanac entries beside Wyn's "Spring. Spring. Spring." (O4 payoff). PT8 at wk 50, G7.

### Phase 8: Final polish and 1.0 (weeks 51-54, ~40 h, range 3-6 wk)
Art/audio/accessibility pass on the new content, save migration across the whole arc, performance re-check on low Android, credits for every pack added since Part One, release page, PT9 (fresh eyes). 1.0 cut Dec 13 2027.

### Post-1.0 updates (former Option B extras, about 200 h at 10 h/week)
One update at a time, roughly 8-10 weeks each: per-region 4-season looks, a 5th/6th deep inhabitant, creatures 5-6, fuller festivals, jars 5-7, `observatory` and `sanctuary` as full regions, character customisation, relaxed/timeless mode, music expansion. Nothing here blocks 1.0.

## 11. Public link (V-09), critical path and dependencies
- **Public link:** shareable by link, but Sensei first shares it with chosen friends only (PT0-PT5). The wider-audience step (public posting, PT6, any listing) requires G5: `LICENSES.md` complete with every shipped pack verified, the Credits screen, **and the Moonbean name/handle claimed**. The cardboard pack and the "fall-guys" name never ship. A missing entry means the pack is removed, not the gate bypassed. The page title and OG tags carry "a Brimble story" (D12).
- **Critical path:** D1 sources (owner) -> S1 greybox -> G0 -> 0.2 -> auto-tool + Turnip -> save schema v1 (fixed by wk 5, includes the Almanac log) -> restoration -> Remember card, discovery, held pocket (0.3) -> crafting and `spring` landmark -> inhabitant pipeline at G3 -> `summer-coast`, inhabitants, festival, clue 9 letter -> Part One -> `autumn`/Keeping -> `winter`/Stargarret -> 1.0.
- **Parallel:** SFX sourcing, icons, onboarding text, release page, footprint decal art. **Roles:** Architect (manifest, save schema), Artisan (`IslaMaterial`, pocket look), World Designer (arcs, clue 9, Telltale rules), Advocate (hints, touch, hold gesture), Skeptic (smoke checklist, ledger, D6 tone check).

## 12. Release cadence and feedback flow
- **Cadence:** a numbered build every 2 weeks (about 20 h): Friday cut, weekend playtest, Monday triage; never push an unplayed build to the stable link. Each build ships a 5-8 bullet changelog, 3 "test this week" asks, build stamp and `CHANGELOG.md` entry; **at most one new jar type and one new system per build**. Saves survive from 0.3 on (announce and export first if a break is unavoidable).
- **Feedback:** report button (0.3: stamp + form link; 0.3.1: screenshot, log tail, save snapshot); Discord; a 5-question form after day 3; GitHub Issues labelled blocker/major/minor/polish/idea; opt-in metrics (session length, day reached, bedtime hour, quit point, errors).

## 13. Cut triggers (automatic, no debate)
- Phase passes 1.5x its estimate: cut Could, then Should, before extending dates. Content is cut by count, never quality.
- A feature passes 2x its estimate: stop, split, ship the smaller slice.
- Two builds in a row miss the Friday cut: next build is stability only.
- Phone fps or load time over budget at any gate: performance preempts features; jars and ambient effects go first.
- PT shows fewer than 3 of 5 want to play again: freeze next-phase scope and iterate on feel for one build.
- More than 3 open blockers: no new features.
- **C-specific:** if Part One slips past wk 38, Phase 6 loses Oswin's beats and creature 3 before the Keeping is touched; if G6 slips, `winter` keeps only the Stargarret finale and the ending beats.
- WIP limit: one new system at a time. Every system ships with typed data tables, a versioned save entry, a debug command and a smoke-test line. Reserve about 20% of each build for bugs and 10% for tooling and tests.

## 14. Do-not-build list (until a gate moves it)
Romance (friendship only); combat and dungeons; character customisation (post-1.0); co-op netcode; level editor or mods; procedural island generation; global weather simulation (jars stay local and temporary; the held pocket is authored, not simulated); farming inside the pocket; per-season re-authored sets on released regions (D5 ceiling); a quest tracker (the Telltale is the pointer); more than one new jar type per build; multi-species breeding; complex economy; achievements and leaderboards; accounts and cloud login; online sharing of Keep-a-moment images (local only); app-store packaging; voice acting; excluded packs and any unverified asset in a public build; monetisation.

## 15. Risks to this plan
- **0.3 does not fit wk 6-8.** With the six opportunities it is ~93 h (~81 h after the first three cuts). Mitigation: communicate wk 8-9, run the cut check at end of wk 6, hold the cut order. A further slip means Almanac page and Moonbean move to 0.3.1.
- C is 54 weeks at best-guess; the Phase 2 growth eats contingency, so plan for 56-60 and treat 46 as unreachable. Part One at wk 33 is the real checkpoint.
- Anchored regions and heavy reuse (D5 ceiling) must hold in Phases 6-7; if a season needs re-authored sets, cut the season, not quality.
- G0 packs ~31 h into 20 h; a one-week slip is expected.
- Tone (D6): the four softenings are writing work inside Phases 4-7; Skeptic checks them at PT4 and PT7.
- Writing and art for deep inhabitants are the highest-variance work; phases drop from the tail.
- Foundation work (tests, save, spikes) delivers no visible value; it is protected because it keeps friends' progress safe.
