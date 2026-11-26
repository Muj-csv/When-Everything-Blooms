# TESTING.md — Quality bar, test strategy, risk register (Isla)

Owner: Skeptic. Status: Phase 1 plan; no production code exists yet. Rulings referenced as R-xx (see session rulings). Nothing below counts as done until its evidence exists (CLAUDE.md).

## 1. Quality bar (a build may be shared only if all hold)
1. Zero open P0 and zero open P1 bugs.
2. FIRST PROOF passes on Sensei's phone and a laptop: open the link, walk, till, plant, water, sleep, see growth, close the tab, reopen, and the crop is still there.
3. No console errors on boot or during the smoke run. Build stamp visible. Bug-report button works.
4. Performance gates (section 5) pass on every T1 device.
5. Save-safety tests (section 6) pass, including a migration from every committed fixture.
6. `LICENSES.md`: every pack used in the build is VERIFIED, or the link is private/unlisted + `noindex` (R-09). No quarantined asset in `dist/` (R-10).
7. CI green: types, lint, unit, integration, asset lint, build, Playwright smoke, size budget, banned-name grep.
8. Culture checklist signed by Sensei for any Filipino-inspired text or content (R-11).

## 2. Workflow: nothing is "done" without evidence
`Implementation -> Independent review -> Testing -> Integration -> Approval`

| Stage | Who | Exit evidence (recorded in the PR/task and in CHANGELOG.md) |
|---|---|---|
| Implementation | Author agent | Change plus tests written with it. Small, one system per change. |
| Independent review | A different agent or person than the author | Written findings, each fixed or explicitly deferred with a reason. Reviewer reads the code, not only the summary. |
| Testing | QA (Skeptic) or the reviewer, never the author alone | Command output (test names, counts), screenshots, device and build stamp. "Not run" is written as "not run". |
| Integration | Chief Architect | Merged to main, CI green, tagged immutable deploy, previous tag kept for rollback. |
| Approval | Chief Architect for routine work; Sensei for creative identity, art direction, platform and major architecture | Logged in DECISIONS.md. |

Rules:
- Never report a test, device run or review that did not happen. A skipped check is listed as skipped.
- A P0/P1 fix is not closed without a regression test in the same change.
- Friend builds are frozen during a round: only P0 hotfixes.
- Gate items needing a real phone or Sensei's input stay "waiting on Sensei" until that evidence arrives.

## 3. Test pyramid (one developer, browser game)
Principle: test the simulation hard, the renderer lightly, the device by hand. The simulation core is three.js-free and runs under Node (R-02), with a fixed tick, seeded RNG and injected clock. Nothing in the sim is mocked.

| Layer | Approx. count (0.3) | Run time | Tooling |
|---|---|---|---|
| Unit | 120-200 | under 5 s | Vitest |
| Integration | 15-25 | under 30 s | Vitest (Node); `fake-indexeddb` (needs a DECISIONS.md entry) |
| E2E smoke | 6-8 | 1-3 min | Playwright, Chromium headless; a WebKit project for API gaps only |
| Manual device | per friend build | 15-20 min | Checklist in section 5 |

Playwright WebKit is not iOS Safari. It cannot sign off memory, thermal or storage-eviction behaviour.

### 3.1 Unit (must cover)
- **Time:** day rollover on sleep and at forced sleep; day 1 starts 15:00; day length read from data (10-12 min start); a 10-minute background gap yields at most one clamped tick of catch-up; days advance by game events, never wall time.
- **Crops:** plant, stage transitions, watered vs dry, crops pause rather than die, harvest yield under a fixed seed, early harvest is a no-op, plant on untilled or occupied tile rejected, tile cleared after harvest, second crop (if built).
- **Inventory:** stack add, overflow, max stack, full inventory returns "didn't fit" and loses nothing, remove more than held rejected, unknown ID rejected, zero or negative quantity rejected, buy/sell atomic (inputs consumed only if output fits and money is enough).
- **Economy:** integer money only; sell-box payout at day end; shop exact-funds purchase.
- **Grid and auto-tool:** world to tile at map edges, footprints, collision, A* path around obstacles and to an unreachable target, auto-tool picks the right action for the targeted tile.
- **Restoration:** contributions accumulate, completion fires exactly once, "Remember" card triggers once, state survives save/load.
- **Save:** see section 6.
- **Data tables:** every item/crop/asset ID referenced exists; every manifest entry has scale and footprint.
- **Determinism:** same seed plus same command list gives the same state hash after 10 in-game days.

### 3.2 Integration (Node)
- Asset lint (every manifest change): paths exist, GLB parses and Draco decodes, triangles within per-category cap, bounding box x scale within footprint +/-20%, no banned names, no file from a quarantined pack, texture size cap unless an exception is logged.
- Save store: IndexedDB write-verify-swap, backup rotation, two simulated tabs (one writer).
- Size budget: first download at most 5 MB (R-05); JS gzip budget set after S1.

### 3.3 Playwright smoke (every PR and before each friend build)
Requires the hook `window.__isla`, active only with `?test=1` (also `?seed=`): `ready` (promise), `getState()`, `dispatch(cmd)`, `fps()`, `stateHash()`. The hook is never active in a normal player URL.
1. Boot: `ready` resolves within 20 s in CI; zero console errors; build stamp visible.
2. Load island: scene populated, player at the spawn tile.
3. Move: keyboard and tap-to-move reach target tiles; collision blocks a rock.
4. Till, plant, water: tile states change; seed consumed.
5. Sleep: day increments; crop stage advances.
6. Harvest: yield appears in inventory; sell box pays at day end.
7. Save, reload: `page.reload()`; state hash equal; export then import equal.
8. Hide: `visibilitychange` hidden produces an autosave.
Also one iPhone-profile touch run (tap to move, no scroll/zoom/callout). At most 1-2 golden screenshots with tolerance.

## 4. Gates by stage
- **Pre-commit:** `tsc --noEmit`, ESLint, Vitest on changed files.
- **CI:** all of section 3, build, size budget, banned-name grep and quarantine-path check on `dist/`.
- **Before each friend build (about 20 min, manual):** T1 device checklist, 15-min iPhone soak with perf HUD, FIRST PROOF, previous-build save migrates, ledger check.

## 5. Performance gates and device matrix
Budget (R-05, mid-range phone): draw calls target <=80, hard cap <=150 (warn above 120); <=150k visible triangles; <=5 MB first download; ~5 s to playable on 4G (fail above 8 s); DPR cap 1.5; one shadow map; Low/Mid/High tiers; no post-processing on phones.

| Metric | Desktop | Mid/low phone |
|---|---|---|
| Median FPS / 1% low | >=60 / >=45 | >=30 / >=24 |
| Heap drift over 15 min | <=10% | <=10% |
| Frames over 100 ms | 0 outside loads | 0 outside loads |
| Context loss or page reload in soak | 0 | 0 |
| Actors on screen | 8 max (R-07), within the above | same |

| Tier | Devices | When |
|---|---|---|
| T1 | Sensei's phone; at least one iPhone on Safari; desktop Chrome | every friend build |
| T2 | Low-end Android (<=4 GB RAM, Chrome); desktop Firefox; iPad Safari if available | every playtest round |
| T3 | In-app browsers (Messenger, Discord); Samsung Internet | every round, quick check |

In-app browsers: confirm the "open in your browser" prompt shows and that saves are not silently stranded there. Detect input by pointer events and `(pointer: coarse)`, never by user-agent. Run a friend device survey first (model, OS, browser, where they open links).

## 6. Save-safety tests (Critical; 95% branch coverage on `save/`)
1. Round trip: `deserialize(serialize(s))` equals `s`.
2. Migration: every `fixtures/saves/v1..vN.json` loads into the current version; a new fixture ships in the same change as any schema change.
3. Corrupt JSON or failed validation falls back to the newest valid backup and tells the player.
4. A save from a newer build is refused and never overwritten.
5. Write is temp key, verify, swap; killing the write mid-way leaves the old save intact.
6. Quota exceeded: visible error, old save kept.
7. Two tabs: only one writes (lock/BroadcastChannel); the other shows a notice.
8. Import validation: reject unknown keys, `__proto__`, wrong types, oversize input; text rendered with `textContent` only.
9. Autosave on `visibilitychange` and `pagehide`; `webglcontextlost` does not lose unsaved state.
10. Export file and string both re-import identically.
11. `navigator.storage.persist()` requested; the 7-day WebKit eviction risk is stated in the playtest brief and export is encouraged.
12. Forward-only migrations keep the pre-migration backup for one version.

## 7. Spikes S1-S4 (gate G0, end of week 2, before feature work; R-09)
Pass or fail is recorded with device, build stamp and numbers. A fail triggers the fallback, not a silent downgrade of the bar.

**S1 Render/perf.** Full 80x64 greybox, instanced props at planned density, both cameras behind one rig, occlusion, one shadow map, Mid tier, on iPhone Safari, low-end Android and desktop.
- PASS: phone gates in section 5 held through a 15-min soak; draw calls <=150 (target 80), triangles <=150k; first download <=5 MB; playable <=8 s throttled 4G; tap accuracy >=95% of 40 taps on the intended tile, per camera; blind screenshot pair (both projections) delivered to Sensei, who picks (tie goes to orthographic, R-03).
- Occlusion: dither-fade ships only if it costs <=2 ms per frame on the low-end Android; otherwise silhouette only (R-04).
- FAIL fallbacks: lower tier defaults, chunk streaming, smaller visible radius. If still failing, "phone equal" becomes "phone supported", which is Sensei's decision.

**S2 Character kit.** Procedural rigid-part chibi, skinned, with idle, walk and tool timings in data (R-07).
- PASS: Sensei picks it from a side-by-side with the packs as matching the world; 8 animated actors fit inside the S1 budget on the low-end Android; no AI-generated character parts.
- FAIL: CC0 rigged base, only after its licence is verified and logged.

**S3 Touch controls (3 friends, week-3 playtest).** Scripted task: walk to a plot, till 4 tiles, plant, water, harvest, one-handed on their own phones.
- PASS: at most 1 wrong-tile action per tester; nobody asks for help; no page scroll, zoom, text selection or callout; works in at least one in-app browser.
- FAIL: virtual joystick plus a facing-tile action.
- If the Pasintabi hold gesture is added later, the script adds: 400-500 ms hold with progress ring, cancel on drag, `-webkit-touch-callout: none`, `user-select: none`.

**S4 Licence ledger.** `LICENSES.md` completed with Sensei's evidence.
- PASS: every pack used in the slice is VERIFIED with a license text and proof, redistribution in a web build is allowed; Draco decoder and three.js notices present and self-hosted; banned-name grep clean.
- Not yet verified: private/unlisted links with `noindex`, and the pack stays out of `dist/`.

## 8. Friend-playtest protocol
**Before:** one frozen build, one intake channel, a 2-3 question brief. Links private until S4 is complete. Sensei picks the testers.

**Consent (shown before play, and in the brief):**
- Playtest of unfinished software; progress may be lost; export your save if you care about it.
- The bug button sends: build stamp, device/OS/browser, GPU name, screen size, last 200 log lines and your save. No names, accounts or contacts.
- Testing is optional and can stop at any time; ask for the data to be deleted any time.
- Anyone under 18 needs a guardian's OK. Keep screenshots and recordings private unless the tester agrees.

**Script (about 20-30 min):**
1. Open the link from where you normally open links (Messenger, Discord, browser). Note what happens.
2. Play without help until you want to stop. Think aloud if you can.
3. Task list: move around; till, plant and water 4 tiles; sleep; harvest and sell; finish the first restoration.
4. Close the tab, reopen, check your farm is still there.
5. Questions: What did you think you were supposed to do? What confused you? Did anything feel fake or touristy? (R-11)

**Collect:** device matrix row, load time, any crash or reload, wrong-tile taps, time to first harvest, where they paused, whether the hook (mystery) was noticed, the culture question, and a 1-5 "would play tomorrow".

**After:** triage within 48 h. Ideas go to a separate suggestions list, never the bug list. Ratings and quotes are filed per round.

## 9. Bug-report template (the in-game button pre-fills starred fields)
```
Title:            [specific, e.g. "Crop disappeared after reload"]
*Build stamp:     (auto)
*Device / OS / browser / GPU / screen / DPR: (auto)
*In-app browser:  (auto yes/no)
Severity guess:   P0 / P1 / P2 / P3 (section 10)
What I was doing:
Steps to reproduce: 1.  2.  3.
Expected:
Actual:
Frequency:        Always / Sometimes / Once
*Save export:     (auto-attached)
*Last 200 log lines: (auto-attached)
Screenshot or video:
```

## 10. Severity levels
| Level | Definition | Response |
|---|---|---|
| P0 | Crash, save loss or corruption, unrecoverable stuck state, security or licence breach | Stop the round, hotfix, regression test, release note |
| P1 | Blocks the core loop (cannot plant, sleep, harvest, sell, or tap targets) or fails a perf gate | Fix before the next friend build |
| P2 | Wrong but playable (visual glitch, bad hint, wrong text) | Scheduled |
| P3 | Polish or idea | Suggestion list |

## 11. Risk register (condensed; L=likelihood, I=impact)
| ID | Risk | L | I | Signal | Mitigation | Owner |
|---|---|---|---|---|---|---|
| K1 | Scope creep beyond R-08 Won't list | H | H | Tasks for non-slice systems appear; phase slips twice | R-08 boundary; new system needs a DECISIONS entry naming what it displaces | Chief Architect |
| K2 | Solo burnout or stall; 6-week target optimistic | H | H | No playable build for 14 days; time on tooling | Playable build every 2 weeks; cut order: second crop, then hero model; allowed pauses | Sensei + Strategist |
| K3 | Licences unverified or redistribution forbidden | H | Crit | Ledger row has no evidence | LICENSES.md; private links; ship only verified packs; swap plan | Sensei |
| K4 | Trademark exposure (cardboard, fall-guys names, brand logos) | M | H | Banned name in `dist/` | R-10 quarantine; CI grep | Architect + QA |
| K5 | iOS memory, context loss, thermal throttling | H | H | Silent reload; fps drops after 5-10 min | S1 soak; DPR cap; handle context loss; tiers | Architect |
| K6 | Save loss or corruption, including eviction and in-app browsers | H | Crit | "My farm is gone" | Section 6; export; backups; in-app warning | Architect |
| K7 | Touch targeting errors | H | H | Wrong-tile actions | S3; tile highlight before commit; joystick fallback | Advocate |
| K8 | Player hidden by buildings; occlusion cost | M | M | Testers lose the character | R-04 silhouette; dither if gate passes | Architect |
| K9 | No character or crop art; style mismatch | M | H | Placeholder capsules at week 3 | S2; procedural crops; IslaMaterial for all loaders | Artisan |
| K10 | Cultural misrepresentation (Pasintabi) | M | H | Tester says "touristy" | R-11 checklist; Sensei validates Tagalog; glossary | World Designer + Sensei |
| K11 | Clone perception ("Stardew in 3D") | M | M | Testers say so in 10 min | Mystery hook in the first 20 min; original UI | Advocate |
| K12 | Sim time bugs (backgrounded tab, rollover) | M | M | Crops skip stages | Clamped tick; event-driven days; tests 3.1 | Architect |
| K13 | Stale or mixed builds | M | M | "Works after hard refresh" | Hashed filenames; no service worker; version check | Architect |
| K14 | Playtest feedback chaos | H | M | Same bug reported 3 ways | Build stamp, bug button, one channel, frozen builds | QA |
| K15 | Owner cannot maintain AI-written code | M | H | Owner cannot explain an approved module | Small reviews; plain patterns; per-system notes | Chief Architect |
| K16 | Untrusted input (imports, names) | L | L | none | Schema validation; `textContent` | Architect |

## 12. Known issues
None yet. No code exists. Open pre-build blockers are tracked in `LICENSES.md` (all packs UNVERIFIED) and in the spike table above, not as bugs.

Update rule: every known issue gets an ID (KI-n), severity, build stamp, repro, owner and status; closed issues stay listed with the fixing change.
