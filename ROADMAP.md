# ROADMAP: Isla (codename)

Owner: Strategist. Status: Phase 1 draft for Sensei's approval. Binding inputs: Chief Architect rulings R-01 to R-12 (round 2). Dates are advisory; the unit of progress is the build, not the calendar.

## 1. Planning assumptions
- One developer (Sensei), about **10 focused h/week** (2 evenings plus a weekend block), with AI pair-programming. Estimates are calendar weeks at that rate.
- Ranges carry about +25% contingency at the total. At 15 h/week multiply durations by 0.67; at 5 h/week by 2.
- Student life (exams, hackathons, org duties) will cause gaps. Plan "buffer weeks" around exams; re-plan at each gate.
- Core systems stay concept-agnostic (R-01). Concept content lives in `docs/design/WORLD.md`.
- Versioning: `0.<slice>.<build>`. Slice 1 = spikes/greybox, 2 = skeleton, 3 = First Harvest, 4 = Core Gameplay, 5 = World Expansion, 6 = Polish. `1.0` = candidate after PT6.

## 2. Owner inputs on the critical path (Sensei must supply)
| Input | Needed by | Blocks |
|---|---|---|
| **R-01 concept choice** (Pasintabi recommended; fallback Low Tide Post) | end of Phase 1 (before week 1) | S1 greybox layout, first restoration, hero model, culture checklist |
| **S4 licence sources** (where each pack came from, licence text or URL) | week 1 | any link beyond about 5 trusted friends (R-09) |
| Camera pick from S1 screenshots (R-03; tie goes to orthographic) | week 2 | terrain/art work in weeks 3+ |
| Character look pick from S2 screenshots | week 2 | G0 |
| Tagalog line validation and culture checklist sign-off (R-11, if Pasintabi) | before PT1 | any Filipino text in a shared build |
| Friend list for PT0/PT1 (3 then 5-8, with devices incl. one iPhone) | week 2 | playtests |

## 3. Phase map
| Phase | Name | Weeks (cumulative) | Hours | Range |
|---|---|---|---|---|
| 1 | Discovery & Planning (now) | pre-week 1 | planning only | 1 week |
| 2 | Playable Foundation | 1-8 (0.3 at wk 6, 0.3.1 at wk 8) | ~80 | 7-10 wk |
| 3 | Core Gameplay | 9-14 | ~60 | 5-8 wk |
| 4 | World Expansion | 15-24 | ~100 | 8-14 wk |
| 5 | Polish | 25-30 | ~60 | 5-8 wk |
| | **Total to 1.0 candidate** | **~30 wk** | ~300 h | **25-40 wk** |

```mermaid
gantt
    title Isla roadmap (advisory; assumes start Mon 2026-11-30, 10 h/week)
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    section Phase 1
    Owner decisions R-01, S4 sources :done, p1, 2026-11-27, 3d
    section Phase 2
    Spikes S1-S4, gate G0           :crit, s, 2026-11-30, 14d
    0.2 Walking skeleton, PT0, G1   :crit, w, 2026-12-14, 7d
    0.3 First Harvest, PT1, G2      :crit, h, 2026-12-21, 21d
    0.3.1 Dock, villager, rain      :t, 2027-01-11, 14d
    section Phase 3
    0.4.x Core gameplay, PT2, G3    :c, 2027-01-25, 42d
    section Phase 4
    0.5.x World expansion PT3-PT5   :e, 2027-03-08, 70d
    section Phase 5
    0.6.x Polish, PT6, 1.0 candidate :p, 2027-05-17, 42d
```

## 4. Gates and spikes (R-09)
Gate G0 sits at the end of week 2, before any feature work. Pass bar and fail action:
| Spike | What | Box | Pass bar | If it fails |
|---|---|---|---|---|
| **S1** render/perf | Full **80x64 greybox**, instanced props at planned density, both camera projections behind one rig, silhouette plus dither-fade occlusion, one shadow map, self-hosted Draco. Blind screenshot comparison and tap-accuracy test. Run on iPhone Safari and a low-end Android. | ~10 h | Budget R-05: draw calls <=80 target (<=150 cap), <=150k tris, <=5 MB first download, ~5 s to playable on 4G, 25+ fps phone. Survives tab background (`webglcontextlost`, storage eviction). | Cut scene budget before any feature. Occlusion dither dropped first (silhouette only). |
| **S2** character kit | Procedural rigid-part chibi, walk/idle/tool timings in data. Screenshots to Sensei. | ~6 h | Sensei approves the look; walk/idle/one tool read clearly at phone size. | Fallback: CC0 rigged base, only after licence verified (R-07). |
| **S3** touch controls | Tap-to-move + A*, tile highlight before commit, one dummy act. Tested at the week-3 PT0 with 3 friends, portrait and landscape. Also the iOS hold gesture if Pasintabi (callout off, 400-500 ms ring, cancel on drag). | ~3 h | At most 1 wrong-tile action per tester; nobody asks for help. | Ship virtual stick plus facing-tile action as default. |
| **S4** licence ledger | `LICENSES.md` entry per pack used; Sensei supplies sources (owner task). Quarantine per R-10. | ~2 h, no code | Every pack in the greybox and slice has an entry. | Links stay private/unlisted (about 5 trusted friends) until complete. |

- **G0 (end wk 2):** S1, S2, S4 resolved and camera/character picks made. Otherwise week 3 is spike-only and PT0 slips one week.
- **G1 (end wk 3):** PT0 results: phone perf, load time, S3 touch. Fail means perf or touch work preempts features.
- **G2 (end wk 6):** PT1: is the loop fun? Also decides stamina (default none), second-crop priority and 0.3.1 order.
- **G3 (end wk 14):** PT2: pacing, villager approach for Phase 4 (character pipeline decision), Phase 4 scope.
- **G4 (end wk 24):** what makes 1.0; cut list for Phase 5.

## 5. Phase 1: Discovery & Planning (now)
- **Goal:** the owner can approve a direction with options, costs and a first build plan. No production code (CLAUDE.md).
- **Deliverables:** `ROADMAP.md`, `GAME_DESIGN.md`, `ARCHITECTURE.md`, `docs/design/ART_DIRECTION.md`, `docs/design/WORLD.md`, `TESTING.md`, `LICENSES.md` template, `docs/research/REFERENCE_GAMES.md`, `DECISIONS.md`, `TASKS.md`.
- **Builds:** none.
- **Acceptance (functional and testable):** every doc exists and cross-references consistently; R-01 (concept), R-03 (camera, via S1) and R-08 (0.3 scope) are listed as owner decisions with a recommendation; each Phase 2 task has an owner, estimate and exit check.
- **Playtest checkpoint:** none. Sensei reviews the docs and answers the owner inputs in section 2.
- **Estimate:** about 1 week of owner review (range 1-2).

## 6. Phase 2: Playable Foundation (weeks 1-8)
- **Goal:** a deployed link where a friend plays a complete first session on PC or phone: arrive, till, plant, water, sleep, harvest, sell, then one restoration that ends in a Remember card.
- **Deliverables:** Vite + TS repo, static deploy with build stamp, asset manifest and curated subset, procedural terrain/character/crop, camera rig, tap-to-move + WASD, auto-tool, day clock, save v1, restoration system, report button, smoke test.

### Builds
1. **0.1 Spike greybox (end wk 2):** S1-S4 outputs, internal only.
2. **0.2 Walking skeleton (end wk 3):** walk on terrain with the chosen camera on phone and PC; tap-to-move; dummy tile act; build stamp. Private link to 2-3 friends.
3. **0.3 First Harvest (end wk 6):** contents below. Friends 5-8.
4. **0.3.1 (end wk 8):** contents below.

### 0.3 First Harvest contents (R-08)
- **Must:** procedural terrain, character and crop; PC and touch input with auto-tool; till, plant, water, sleep, harvest; sell box and seed shop; day/night with Day 1 starting 15:00; day length is a data value (start 10-12 min); no stamina; crops pause rather than die; **one Repair-type restoration about 15-20 min in, ending in a "Remember" card** (DOM card, renderer still, about 3 lines; also the mystery hook); versioned save/load in IndexedDB with export (autosave on sleep and `visibilitychange`); bug-report button and build stamp; onboarding hints; smoke test; text-size and reduced-motion toggles.
- **Should:** a second crop; SFX (6-8) and one loop; settings sheet.
- **Won't (0.3.1 or later):** talking villager, crafting, rain, fishing, decoration, animals, seasons, brush-drag, dock overnight Rebuild.
- **Slice limits:** at most about 48x36 playable tiles (areas 1-3 of the chosen concept); one new hero model at most (Pasintabi: bahay kubo, stilt-cabin fallback); the World Designer names the first restoration per concept; the rest of the island stays hidden behind colliders.

### 0.3.1 contents (about 20 h, 2 weeks)
Static villager (4-6 lines on the Remember card's dialogue box, no schedule), dock Rebuild with overnight stage, second crop (if not in 0.3), rain, full bug report with screenshot and save snapshot. Order is re-set at G2 from PT1 feedback.

### Acceptance (functional and testable)
- Loads to playable in about 5 s on 4G (<15 s hard fail); 30+ fps desktop, 25+ fps mid-range phone; first download <=5 MB.
- A new player completes arrive, till, plant, water, sleep, harvest, sell, buy seeds, Repair, Remember with no instructions beyond in-game hints.
- Reload or close the tab mid-day and the save restores; export then import gives an identical state (fixture test).
- Crops pause, never die; sleeping at any time works; clock pauses in menus and hidden tabs.
- Report button attaches version, device, log tail; smoke checklist passes on Chrome desktop, Android Chrome, iOS Safari.
- No excluded asset (R-10) in the bundle; ledger covers every shipped pack.

### Playtest checkpoints
- **PT0 (end wk 3, 2-3 friends, 10 min, own phones, portrait and landscape):** Did it load? Can you move where you meant to? Any wrong-tile taps (count them)? Any camera discomfort? Device and browser?
- **PT1 (end wk 6, 5-8 friends, 20-30 min):** Where did you get stuck? Did you see the Remember card, and what do you think happened here? Did anything feel fake or touristy (R-11)? Would you play tomorrow (1-5)? One thing you want next. Pass: 3 of 5 reach day 3, median session over 15 min, no blocker in the first 10 min.
- **PT1b (end wk 8, same friends):** is the villager and the dock rebuild welcome; do bugs from PT1 stay fixed.
- **Estimate:** 0.3 about 62 h = 6 weeks (range 6-7, no slack); 0.3.1 about 2 weeks. **Phase 2: 8 weeks (range 7-10).**

### Phase 2 week-by-week
| Wk | Focus | Output | Gate / playtest |
|---|---|---|---|
| 1 | Repo, deploy by day 3, build stamp; S4 ledger (owner sources); S1 greybox 80x64 and first iPhone/Android run; S2 look options | Live link (private), `LICENSES.md` v0 | |
| 2 | S1 both cameras, occlusion, tap-accuracy test; S2 walk/idle/tool; screenshots to Sensei for camera and character picks | 0.1 internal | **G0** |
| 3 | Procedural terrain in the slice; character with chosen look; A* tap-to-move + WASD; camera zoom steps; dummy tile act (S3) | **0.2 walking skeleton** | **PT0, G1** |
| 4 | Auto-tool lookup table; seed pouch and inventory; crop (4 stages, data table); till/plant/water; gathering | Loop minus sell | internal |
| 5 | Day clock (15:00 start), sleep and morning card; sell box and seed stall; save v1 and autosave on hide; Repair board | Full loop | internal; **cut check** |
| 6 | Transformation moment and Remember card; onboarding hints; polish and smoke test; bug-report button; send 0.3 | **0.3 First Harvest** | **PT1, G2** |
| 7-8 | 0.3.1: villager, dock Rebuild, rain, full report; fix PT1 majors first | **0.3.1** | PT1b |

## 7. Phase 3: Core Gameplay (weeks 9-14, 0.4.x)
- **Goal:** a game with progression and a reason to return daily.
- **Deliverables:** 4-5 crops, crafting (workbench, about 8 recipes), tool upgrades (2 tiers), 3 restoration projects that visibly unlock areas, storage chests, proper shop UI, accessibility baseline, settings, SFX plus music loop, quest log or hints, save migration tested across 3 builds. Stamina only if G2 evidence demands it.
- **Builds:** 0.4.0 crafting + crops (wk 10); 0.4.1 restorations 2-3 and unlocks (wk 12); 0.4.2 economy tuning, audio, settings (wk 14).
- **Acceptance:** a 14-day run is completable with a clear progress curve; every unlock visibly changes the map; no save loss across 3 consecutive builds; one-handed touch UI works; a fresh player finishes onboarding unaided; no soft-lock in the restoration chain (state-machine debug tool).
- **Playtest PT2 (end wk 14, 8-10 friends, one weekend async, 45-60 min):** Did days feel aimless or rushed? Pacing and grind, price/time balance, restoration motivation, bedtime hour (logged). Pass: median reach day 5, majority want to continue.
- **Estimate:** 6 weeks (range 5-8), about 60 h.

## 8. Phase 4: World Expansion (weeks 15-24, 0.5.x)
- **Goal:** the island feels alive and mysterious; the life-sim pillar arrives.
- **Deliverables, in order (each its own build; drop from the tail when behind):** (1) fishing, 6-8 species; (2) 2-3 villagers with simple schedules, dialogue and 3 quests each (character pipeline decided at G3); (3) mystery chapter 1 (2 locations); (4) first season change plus festival; (5) one animal species with simple care; (6) basic house decor (placement grid, about 20 items).
- **Builds:** 0.5.0 fishing (wk 17), 0.5.1 villagers (wk 20), 0.5.2 mystery + festival (wk 23), 0.5.3 animal/decor (wk 24, droppable).
- **Acceptance:** a 2-3 h session has variety (farm, fish, talk, explore); every quest completes and cannot soft-lock; villagers never walk through walls; mystery chapter 1 ends on a clear emotional beat; max 8 animated actors on screen; frame budget R-05 still met.
- **Playtests:** PT3 after fishing (wk 17), PT4 after villagers (wk 20: dialogue tone, quest clarity, cultural resonance, "did anything feel fake or touristy"), PT5 after mystery and festival (wk 24: "did you want to know more?").
- **Estimate:** 10 weeks (range 8-14), about 100 h. Highest variance: assets, writing, culture validation.

## 9. Phase 5: Polish (weeks 25-30, 0.6.x then 1.0 candidate)
- **Goal:** stable, handcrafted-feeling, ready for wider audience; a sustainable keep-improving mode.
- **Deliverables:** art upgrade pass (character, crops via stable manifest IDs), animation and audio pass, UI/UX and accessibility pass, performance work (instancing, LOD, load time), localisation hooks (English and Filipino strings), save robustness and backup, opt-in basic telemetry, release page.
- **Builds:** 0.6.0 art/audio (wk 27), 0.6.1 perf/accessibility (wk 29), 0.9.0 release candidate (wk 30).
- **Acceptance:** crash-free sessions over 98%; 30 fps on mid-range phone, 60 on desktop; a first-time player completes day 1 unaided; no open blocker or major bug; culture and accessibility reviews signed off by Sensei.
- **Playtest PT6 (wk 28-30, 15-20 people incl. friends of friends, unlisted open beta):** fresh-eyes onboarding, device spread, long-session stability.
- **Estimate:** 6 weeks (range 5-8), about 60 h. After 1.0: 2-week content/fix cycles.

## 10. Critical path and dependencies
Concept choice (R-01, owner) and S4 sources (owner) -> S1 greybox -> G0 -> procedural terrain + character + A* (0.2) -> auto-tool + crop + gathering -> save schema v1 (fixed by wk 5; migrations are costly later) -> restoration system -> Remember card (0.3) -> crafting and unlocks (Phase 3) -> character pipeline decision at G3 -> villagers and quests (Phase 4).
- **Parallel and floating:** SFX sourcing, UI icons (auto-render), onboarding text, changelog, release page, glossary.
- **Dependencies on other roles:** Architect (manifest, save schema, deploy, error endpoint), Artisan (`IslaMaterial`, recolour recipes), World Designer (first restoration per concept, culture checklist), Advocate (hints, touch UI), Skeptic (smoke checklist, device matrix, ledger).

## 11. Release cadence and feedback flow
- **Cadence:** a numbered build every 2 weeks (about 20 h): Friday cut, weekend playtest, Monday triage. Blocker hotfixes any time. Never push an unplayed build to the stable link; use preview links for Sensei.
- **Each build ships with** a 5-8 bullet player changelog (on the title screen), 3 specific "test this week" asks, build stamp (version, git hash, date), and `CHANGELOG.md` entry.
- **Links:** private/unlisted until S4 is complete. Saves survive from 0.3 on; if a break is unavoidable, announce it and provide export first.
- **Feedback flow:** (1) in-game report button (0.3: build stamp + pre-filled form link; 0.3.1: auto screenshot, log tail, save snapshot; webhook never exposed in client code); (2) Discord channels for announcements, bugs, screenshots; (3) 5-question form after day 3 or on quit; (4) GitHub Issues labelled blocker/major/minor/polish/idea with a milestone per build; blockers before features, ideas to a parking lot; (5) lightweight opt-in metrics: session length, day reached, bedtime hour, quit point, errors.

## 12. Cut triggers (automatic, no debate)
- Phase passes 1.5x its estimate: cut Could, then Should, before extending dates.
- A feature passes 2x its estimate: stop, split, ship the smaller slice.
- Two builds in a row miss the Friday cut: next build is stability only.
- Phone fps or load time over budget at any gate: performance preempts features.
- PT shows fewer than 3 of 5 want to play again: freeze next-phase scope and iterate on feel for one build.
- More than 3 open blockers: no new features.
- **0.3 cut order if behind at end of wk 5:** dither occlusion (silhouette only), second crop, audio, then Remember card shrinks to an Inspect line. Never the transformation moment or save versioning.
- WIP limit: one new system at a time. Every system ships with typed data tables, a versioned save entry, a debug command and a smoke-test line. Reserve about 20% of each build for bugs and 10% for tooling and tests.

## 13. Do-not-build list (until a gate moves it)
Co-op netcode (keep architecture clean only); level editor for players or mod support; romance and deep relationship trees; combat and dungeons; procedural island generation; full weather and 4-season simulation (beyond rain and one season change); multi-species animal breeding; complex economy; achievements and leaderboards; accounts and cloud login; app-store packaging; voice acting; character creator; tide system (unless Low Tide Post is chosen); grotto interior and bayanihan crowds (Pasintabi, later); excluded packs (R-10) and any asset with an unverified licence in a public build; monetisation.

## 14. Risks to this plan
- 0.3 has about zero slack at 62 h; any exam week pushes PT1. Mitigation: the cut order above, and builds, not dates, are the unit.
- G0 packs a lot into two weeks (see Round 3 note); week 3 can become spike-only.
- Asset and culture work (hero model, validated Tagalog) are owner-dependent and can stall Phase 4.
- Foundation work (tests, save, spikes) delivers no visible value; it is protected because it keeps velocity and friends' progress safe.
