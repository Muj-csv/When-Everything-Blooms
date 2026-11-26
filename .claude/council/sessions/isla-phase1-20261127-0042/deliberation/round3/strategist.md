## Strategist Final Position — Isla Roadmap, 0.3 First Harvest, Release Cadence

**Revised recommendation:** Adopt R-08 and R-09 as written. Weeks 1-2 are spikes S1-S4 ending at gate G0. Week 3 ships the walking skeleton (0.2) to 2-3 friends (PT0). Week 6 ships 0.3 First Harvest (PT1). 0.3.1 (weeks 7-8) closes Phase 2. Everything else waits for PT1 evidence.

**Concessions made (scope or process added back, and why):**
- S1 now runs on the full 80x64 greybox with both cameras and occlusion (Skeptic T4). A pass on a small scene would validate the wrong thing.
- Touch is tested at PT0 with 3 friends in portrait and landscape (S3, Advocate). G0 gates perf, character and licences. G1 at week 3 gates touch.
- The Remember card moves into 0.3 as a Must (replaces my ruin-and-locked-door hook). The first restoration is a Repair, not an overnight Rebuild.
- Day 1 at 15:00, day length as a data value (10-12 min), no stamina in the plan. Stamina is decided at G2 only on playtest evidence.
- Second crop is a Should, not a Must. Dock rebuild, villager, rain and the full bug report go to 0.3.1.
- Phase 3 gains crafting (about 8 h) and loses stamina (about 6 h): net near zero.

**Non-negotiables:**
- In 0.3: feel (movement, tap-to-move, camera), the transformation moment plus Remember card, versioned save with export, build stamp and bug-report button, autosave on visibilitychange, smoke test.
- Not moved: LICENSES.md (S4) before any link goes beyond about 5 trusted friends. The concept (R-01) and S4 sources are owner inputs on the critical path.
- Deferred: crafting, villager, rain, fishing, decor, animals, seasons, brush-drag.

**Implementation notes:**
- Cadence: a build every 2 weeks (Friday cut, weekend playtest, Monday triage). Version `0.<slice>.<build>`; build stamp on screen and in every report.
- Cut order if behind at end of week 5: dither-fade occlusion, then second crop, then audio, then the Remember card shrinks to an Inspect line. Never the transformation.
- Success metrics (PT1): 3 of 5 reach day 3; median session over 15 min; no blocker in the first 10 min; at least 3 of 5 saw the Remember card and can guess what happened.
- Estimate: 0.3 is about 62 h (6 weeks, range 6-7) with no slack. Total to 1.0 candidate about 30 weeks (range 25-40) at 10 h/week.
- Disagreement noted, still followed: G0 at end of week 2 packs S1 (full greybox, both cameras, occlusion, 2 devices), S2 and S4 into about 20 h. Tight. If S1 overruns, week 3 becomes spike-only and PT0 slips one week. Occlusion dither is the first item cut from S1.
