## Skeptic Final Position — Isla Phase 1 (Round 3)

**Revised recommendation:** Accept the rulings. PRISM stays **REFINE, now "GO to G0 only"**: start the four spikes at once. Production feature work (R-08) is unlocked only when S1 and S2 pass and S4 is under way. All other work waits.
**Concessions made:** (1) Draw-call hard cap 150 (R-05) instead of my 120 phone cap; I keep 80 as the gate target, and a build over 120 gets a warning. (2) 80x64 greybox for S1, not 40x40; I asked for this. (3) Procedural-only characters (R-07) and the Pasintabi pick (R-01) lower my asset and differentiation risk; I accept the cultural risk under R-11. (4) Dither-fade occlusion is optional (R-04).
**Non-negotiables before any shared link:**
- S4 ledger complete for every pack in the build; every other pack stays out of `dist/`. Links private/unlisted plus `noindex` until then (R-09).
- Banned-name grep (`fall-guys`, `cardboard`, `amazon`) and a quarantine-path check pass in CI on `dist/` (R-10).
- Save contract written in ARCHITECTURE.md with committed fixtures. Autosave on `visibilitychange`/`pagehide`. Export works. In-app-browser warning shown.
- Build stamp and bug-report button in the build; FIRST PROOF passes on Sensei's phone and a laptop.

**PRISM conditions after the rulings**
| # | Condition | Status |
|---|---|---|
| 1 | Scope Boundary / DO-NOT-BUILD | **Met by plan.** R-08 Must/Should/Won't plus a 48x36 slice, 1 hero model, 1 restoration. |
| 2 | S1 mobile perf | **Needs evidence.** Plan accepted: 80x64 greybox, both cameras, real devices, 15-min soak. |
| 3 | S2 character | **Needs evidence.** Procedural kit; Sensei's blind pick plus 8-actor cost. |
| 4 | S3 touch | **Needs evidence.** Auto-tool lowers risk; 3-friend test still required. |
| 5 | Licence ledger | **Needs evidence from Sensei.** Quarantine (R-10) is met by plan; verification is not. |
| 6 | Differentiation | **Met as options.** Sensei picks; Pasintabi recommended. |
| 7 | Save contract | **Partly met.** R-08 requires versioned IndexedDB + export; the schema and fixtures are not written yet. |

**Implementation notes**
- Test hook `window.__isla` is enabled only with `?test=1`: `ready`, `getState()`, `dispatch(cmd)`, `fps()`, seeded `?seed=`. It is absent from production builds unless the flag is given.
- Perf gates are measured on a real iPhone and a low-end Android. Playwright WebKit is not iOS Safari and cannot sign off a perf gate.
- Every P0/P1 fix lands with a regression test in the same change.

**Rulings I disagree with (both Medium; recommend a Chief Architect decision)**
1. **R-09 sequencing:** S3 runs at the week-3 playtest, after G0 (end of week 2), so G0 cannot judge touch. Either G0 passes without S3 and touch UI is marked provisional, or the 3-friend test moves into week 2 on the S1 greybox.
2. **R-08 timeline:** about 60 h for the Must list, and the 2 spike weeks come first. Add 30%. Treat the end of week 6 as the optimistic date, and cut "second crop" and the hero model (stilt-cabin fallback) first.
