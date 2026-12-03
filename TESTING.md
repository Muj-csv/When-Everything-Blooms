# TESTING.md — Quality bar, test strategy, risk register (When Everything Blooms, codename Isla)

Owner: Skeptic. Status: Phase 1 plan, updated for Sensei's final direction (`docs/brief/03-final-creative-direction.md`) rulings-v2 (V-01..V-11) and rulings-v4 (D1-D12, O1-O6). No production code exists yet. Canonical numbers come from rulings-v2 **V-10** and `ARCHITECTURE.md` §17; this file references them and never redefines them. Rules: GAME_DESIGN.md. Data model: ARCHITECTURE.md. Nothing below counts as done until its evidence exists (CLAUDE.md).

**PRISM verdict:** REFINE. The owner's REFINE decisions are now made (rulings-v4: D2, D4-D7, D9-D12, O1-O6). Remaining evidence is S1-S4 (section 7), plus owner inputs D1 and D3.

## 1. Quality bar (a build may be shared only if all hold)
1. Zero open P0 and zero open P1 bugs.
2. FIRST PROOF passes on Sensei's phone and a laptop: open the link, walk, till, plant, water, sleep, see growth, close the tab, reopen, and the crop is still there.
3. No console errors on boot or during the smoke run. Build stamp visible. Bug-report button works.
4. Performance gates (section 5) pass on every T1 device.
5. Save-safety tests (section 6) pass, including a migration from every committed fixture.
6. Licences (V-09, section 7.4): **private/preview builds** may use UNVERIFIED packs. **Public-channel builds** (`main`, `beta`) need every shipped pack VERIFIED in `LICENSES.md` and listed on the in-game Credits screen. The wider-audience step (G5) also needs the name check in 7.4.
7. CI green: types, lint, unit, integration, `content:validate`, build, size gate, banned-name grep, Playwright smoke.
8. No excluded asset in `dist/` (cardboard, the "fall-guys" name, casino money/slots, and the other V-09 exclusions); casino dice/cards/wheel only with `approved: true` and Sensei's sign-off.

## 2. Workflow: nothing is "done" without evidence
`Implementation -> Independent review -> Testing -> Integration -> Approval`

| Stage | Who | Exit evidence (recorded in the PR/task and in CHANGELOG.md) |
|---|---|---|
| Implementation | Author agent | Change plus tests written with it. Small, one system per change. |
| Independent review | A different agent or person than the author | Written findings, each fixed or explicitly deferred with a reason. Reviewer reads the code, not only the summary. |
| Testing | QA (Skeptic) or the reviewer, never the author alone | Command output (test names, counts), screenshots, device and build stamp. "Not run" is written as "not run". |
| Integration | Chief Architect | Merged to main, CI green, tagged immutable deploy, previous tag kept for rollback. |
| Approval | Chief Architect for routine work; Sensei for creative identity, art direction, platform and major architecture | Logged in DECISIONS.md. |

Rules: never report a test, device run or review that did not happen; a skipped check is listed as skipped. A P0/P1 fix is not closed without a regression test in the same change. Friend builds are frozen during a round (P0 hotfixes only). Items needing a real phone or Sensei's input stay "waiting on Sensei" until that evidence arrives. **Cross-doc rule:** a test that pins a number cites its source doc and section; if docs disagree, the test follows the V-11 owner and the conflict is logged in the council review.

## 3. Test pyramid (one developer, browser game)
Test the simulation hard, the renderer lightly, the device by hand. The sim core is three.js-free and runs under Node (ARCH §4), with a fixed 60 Hz step, seeded RNG streams and no wall clock. Nothing in the sim is mocked.

| Layer | Approx. count (0.3) | Run time | Tooling |
|---|---|---|---|
| Unit | 150-230 | under 5 s | Vitest (Node, no jsdom) |
| Integration | 15-25 | under 30 s | Vitest (Node); `fake-indexeddb` (needs a DECISIONS.md entry) |
| E2E smoke | 8-10 | 1-3 min | Playwright, chromium + webkit, desktop + mobile viewport |
| Manual device | per friend build | 15-20 min | Checklist in section 5 (Playwright WebKit is not iOS Safari: no memory, thermal or eviction sign-off) |

### 3.1 Unit (must cover)
- **Time** (GAME_DESIGN §3): `dayLengthRealMinutes` read from data (10) = 30 real s per game hour; Day 1 starts 15:00; day span 06:00 → 02:00; nudge at 00:00, doze at 02:00 runs the same DailyTick as sleep, no penalty; clock pauses on any sheet/card/menu and hidden tab; a 10-minute background gap yields at most one clamped catch-up; days advance only by sleep/doze, never wall time.
- **Inventory:** stack add, overflow, max stack, "didn't fit" loses nothing, over-remove rejected, unknown id rejected, zero/negative qty rejected, buy/sell atomic.
- **Economy:** integer coins only; coins never on the HUD; sell box pays in the DailyTick; seed purchase needs exact funds; **the §14 Day-3 script is reproducible** with the chosen sell rule (review X13); restoration never costs coins and no restoration input is sold.
- **Grid and auto-tool:** world→tile at map edges; footprints; collision; A* around obstacles and to an unreachable target (walk to nearest, marker shakes); auto-tool table; **till never applies to a planted tile**; a selected jar routes to `useJar`, never `act`.
- **Restoration** (V-10): Repair completes **in the delivery step** (no scaffold, no overnight); Rebuild stages complete only in the DailyTick; partial deliveries persist; `restorationCompleted` and the Remember card fire exactly once; survives save/load; Remember card pauses the clock.
- **Data tables / content:validate:** every referenced id exists; every manifest model has scale and footprint; banned names absent; two jar types sharing `since` fails.
- **Determinism:** golden run (ARCH §19): fixed seed + scripted Commands for 7 days incl. one jar and one season release → state-hash snapshot, equal on Node, chromium and webkit.

### 3.2 Crops: Turnip and Moonbean (GAME_DESIGN §6 owns the numbers)
| ID | Case | Expected |
|---|---|---|
| CR-1 | Turnip planted + watered D1, watered D2 | stage 0 → 1 → 2 (ripe) at D3 wake; 3 data stages, 3 meshes |
| CR-2 | Turnip not watered one night | same stage, `paused` flag, label "Thirsty: waiting for water"; never dies after 30 dry days |
| CR-3 | Turnip on frost-touched soil | no growth change; label "Turnips don't mind frost" |
| CR-4 | Moonbean, open sky, never watered | +1 per night; ripe after 3 nights (4 stages); no water verb offered |
| CR-5 | Moonbean on a `covered` tile | paused, "Can't see the sky"; the label shows **before** planting while seeds are held |
| CR-6 | Moonbean frost-touched night 1 (jar), open sky night 2 | stage 0 → 2 → 3; ripe at D+2 |
| CR-7 | Moonbean on the natural frost beds | ripe in 2 nights; stage never exceeds ripe (no overflow when +2 hits stage 2) |
| CR-8 | Moonbean with jar flag off (cut path) | frost beds alone ripen it; no story beat or hint references a jar |
| CR-9 | Harvest before ripe | no-op with a label; ripe harvest gives yield under a fixed seed and clears to tilled dry |
| CR-10 | Familiar crop when the calendar leaves its season (post-0.3) | `dormant`, never dies, resumes when the season returns; magical crops ignore the calendar |
| CR-11 | §14 first-30-minutes fixture | scripted Commands reproduce: D3 Turnips ripe; D4 Moonbeans ripe (frost path); D5 ripe (open-sky path) |

### 3.3 Weather jars (GAME_DESIGN §5 rules; ARCH §12 model)
| ID | Case | Expected |
|---|---|---|
| J-1 | Fill at a fill spot | `charge = 1`, `source = region`; fill spot dims; a second fill of the same jar that day is rejected with a reason; brightens at dawn |
| J-2 | `useJar` validation | rejected with no charge, indoors, other area; out of reach → `moveTo` then use; the jar returns empty |
| J-3 | Area bounds | 3×3 centred on the tile; clamped at every map edge and corner; **no wrap** to the next row (`i = z*width + x`) or negative index; never larger than 5×5; footprint preview tiles == applied tiles |
| J-4 | Overlap | same weather again: no extra effect, "Already frost-touched"; a different weather replaces the older on overlapped tiles only (review X9) |
| J-5 | Expiry at dawn | DailyTick order: growth reads the effect **before** expiry; effect used at 01:50 then doze at 02:00 still counts that night; an effect made 00:00-02:00 belongs to the same game day; `weatherEffectEnded` emitted exactly once; `fx` rebuilt |
| J-6 | Save | mid-day save with a live effect restores the effect list and an identical `fx` bitmask; hide snapshot keeps it; no effect survives past the next DailyTick after reload |
| J-7 | Caps | ≤3 active effects; at most one emitter (newest effect gets it); reduced motion: no particles, static tile pattern |
| J-8 | Stacking | same-weather filled jars stack ×2 in one slot (or ARCH changes `stackMax`; review X9) |

### 3.4 Season system: "the year grows back" (V-02; ARCH §10)
| ID | Case | Expected |
|---|---|---|
| SE-1 | New game | `calendar.released` = the hub season only; every region with `released = false` reports `effectiveSeason = heldSeason` whatever the calendar |
| SE-2 | Release event | completing a restoration with `releases` emits `restorationCompleted` then `seasonReleased` **once, in the same step**; `released = true`; season inserted in canonical order, no duplicate; `newToCalendar` correct |
| SE-3 | First spring release | the Lean/early spring → full spring change is represented and observable (review X2); not a silent no-op |
| SE-4 | Idempotence | re-delivery, replayed Command envelopes and reload never re-emit or duplicate |
| SE-5 | No mid-season jump | the current season runs to its end; the new one enters at the next rollover; crops planted before release are unchanged |
| SE-6 | Cycling | 1, 2, 3, 4 released seasons cycle in canonical order; an out-of-order `dbg releaseSeason` still yields canonical order; `year++` on wrap |
| SE-7 | Save and migration | fixtures: pre-release, released-awaiting-rollover, post-rollover; `heldSeason` copied into the save survives an authored-content edit; a `released` region whose season is missing from the list is repaired and logged; 0.3 schema-1 save migrates to the first release build |
| SE-8 | Determinism | the golden run with a release gives one hash; release → reload → continue == uninterrupted run; shuffling region insertion order does not change the hash (sorted-id iteration) |
| SE-9 | Render | the release tween rebuilds no chunks (counter); no seam at the region border; reduced motion = 600 ms crossfade |
| SE-10 | Later rules (when confirmed) | first-time festival cannot be missed; WORLD's "year stops on its last day until the Yearwheel" holds across sleep and reload |

### 3.5 Integration (Node)
- Asset lint on every manifest change: paths exist, GLB parses, Draco decodes, triangle caps, bbox × scale within footprint ±20 %, no banned names, no quarantined path, texture size cap unless logged.
- Save store: IndexedDB write-verify-swap, `current → bak0..bak2` rotation, two simulated tabs (one writer).
- Size gate: first download ≤5 MB gz, main JS ≤450 KB gz (ARCH §17).

### 3.6 Playwright smoke (every PR and before each friend build)
Uses the hook **`window.__isla`, present in dev/test builds only** (removed from prod by `define`; ARCH §19): `ready`, `dispatch(cmd)`, `step(n)`, `state()`, `hash()`, `loadSave(json)`, `exportSave()`. Only `?bench` and `?tier=` work in prod.
1. Boot: `ready` resolves within 20 s in CI; zero console errors; build stamp visible.
2. Island: scene populated, player at the arrival tile; held-region edge in view.
3. Move: keyboard and tap-to-move reach target tiles; collision blocks a rock.
4. Till, plant, water: tile states change; seed consumed.
5. Sleep: day increments; crop advances; wake card text.
6. Harvest and sell: yield in inventory; sell box pays in the DailyTick.
7. Repair: deliver → transformation → Remember card → unlock; canonical save written.
8. Save, reload: `page.reload()`; `hash()` equal; export then import equal.
9. Hide: `visibilitychange: hidden` writes the suspend snapshot.
10. Mobile viewport: no `post-*` chunk requested; Credits lists every manifest pack.
Also one iPhone-profile touch run (no scroll, zoom, callout). At most 1-2 golden screenshots with tolerance (not gating).

### 3.7 v4 additions (rulings-v4; 0.3 unless stated). Numbers cite the ruling, never redefine it.
| ID | Case | Expected |
|---|---|---|
| O1-a | Enter/exit the held pocket (3-4 tiles past the rime-line) | free exit both ways; no farming/till/jar use inside; wind 15 %; flakes at head height; footsteps muffled; one icicle fill spot inside; save inside reloads inside or at the edge, never stuck |
| O1-b | Colliders and clock | pocket walls and props block; A* to a point beyond the pocket walks to the nearest tile; pill reads "—:—" while sim time still advances (hash after N steps equals the no-pocket run); sheets still pause the clock |
| O2-a | Dawn footprints | one decal set per dawn, village path to hedge and back, no text; same seed = same trail; no stacking after reload or two sleeps |
| O2-b | After the keep is taken | trail ends at the empty hollow; Wyn at night; reduced motion and low tier unaffected |
| O3 | Compass per state | table-driven: not released → uphill at the Stargarret; each release → next held moment; final → Stargarret; reload and replayed `seasonReleased` give the same bearing; no quest tracker UI |
| O4 | Almanac log | append-only (edit/delete rejected); entries carry day numbers; ~20 types, each logs once; survives migration from every fixture; size cap (entries and bytes) drops nothing silently, warns and stops; import rejects oversize; `textContent` only |
| O5 | Bottle this view (0.3.1) | HUD absent in the PNG (pixel-diff vs HUD layer); title + "Brimble" + day stamped; `toBlob` saves locally, zero network requests; shelf cap 12 (13th replaces oldest, tested); `navigator.share` absent falls back to download; failure keeps the game running |
| O6 | HoldRelease | ring ~0.8 s; cancels on move/drag/lift; toggle mode; not confused with HoldRepeat (farm tiles only); finale uses it |
| D7 | Jar matters in 0.3 | tint-only jar: the 2-tile frost beds alone cannot ripen the crop fast enough for the Day-4 script, the jar does (CR-11 measures it); a no-jar run is measurably slower; frost beds are exactly 2 tiles |

## 4. Gates by stage
- **Pre-commit:** `tsc --noEmit`, ESLint (module boundaries; no `Math.random`/`Date` in the sim), Vitest on changed files.
- **CI:** all of section 3, `content:validate`, build, size gate, banned-name grep and quarantine check on `dist/`, public-channel licence gate (7.4).
- **Before each friend build (~20 min, manual):** T1 checklist, 10-min iPhone soak with the perf overlay, FIRST PROOF, previous build's save migrates, ledger check.
- **Cut order if 0.3 is behind at end of week 5 (D-020):** (1) weather-jar prototype, (2) dither occlusion, (3) Moonbean, (4) audio, (5) Remember card shrinks to an Inspect line. Never cut: the transformation moment, the discovery object, save versioning. **v4 order (D7):** dither → second crop polish → audio → jar emitter (tint-only jar stays) → Remember card to an Inspect line. Each cut path is tested (CR-8; **J-9:** emitter off → the jar is tint-only, still interactable, never removed; the 0.3 run completes).

## 5. Performance gates and device matrix (V-10; ARCH §17)
| Budget | Target | Hard cap / fail |
|---|---|---|
| Frame time p95 | desktop ≤16.7 ms; mid phone ≤33 ms (≥30 fps) | low Android ≤40 ms (floor); no public build while low-device `?bench` p95 > 40 ms |
| Draw calls (shadow pass included) | ≤80 | ≤150 (warn above 120) |
| Visible triangles | ≤150k | — |
| First download (gz) | ≤5 MB | 5 MB (CI fails) |
| Time to playable | ~5 s on 4G | 10 s |
| DPR | 1.5 on phones; 2.0 on desktop High | — |
| Tiers | auto-picked from the first 5 s; auto-drop one step on sustained p95 over cap (post → shadows → grass → DPR), ≤1 per 30 s, never auto-raise, **no toast** | forced slowdown triggers exactly one drop |
| Frames over 100 ms | 0 outside loads | — |
| Heap | ≤150 MB, drift ≤10 % over the soak | 250 MB |
| Actors | ≤8 animated (R-07) | — |

| Tier | Devices | When |
|---|---|---|
| T1 | Sensei's phone; at least one iPhone on Safari; desktop Chrome | every friend build |
| T2 | Low-end Android (≤4 GB RAM, Chrome); desktop Firefox; laptop iGPU; iPad Safari if available | every playtest round |
| T3 | In-app browsers (Messenger, Discord); Samsung Internet | every round, quick check |
In-app browsers: the "open in Safari/Chrome to keep your save" banner shows and saves are not silently stranded. Detect input by pointer events and `(pointer: coarse)`, never by user-agent. Run a friend device survey first.

## 6. Save-safety tests (Critical; 95 % branch coverage on `save/`)
1. Round trip: `deserialize(serialize(s))` equals `s`, including `calendar.released`, `regions`, `areas[].effects`, jar `meta` and fill-spot state.
2. Migration: every `tests/fixtures/saves/v1..vN.json` loads into the current schema; a new fixture ships with any schema change; migrations are never deleted.
3. Corrupt JSON or failed validation falls back to the newest valid backup and tells the player.
4. A save with `schema > current` opens read-only and is never overwritten.
5. Write is serialize → parse → shape check → atomic rotate; killing the write mid-way leaves the old save intact.
6. Quota exceeded: visible leaf warning, old save kept, auto-retry.
7. Two tabs: `navigator.locks` keeps one writer; the other opens read-only with a notice.
8. Import: rejects unknown keys, `__proto__`, wrong types, oversize input; text rendered with `textContent` only.
9. Triggers (V-10): canonical save on sleep, on `restorationCompleted`, on area change; suspend snapshot on `pagehide`/`visibilitychange`, resumable once, cleared by the next canonical save; `webglcontextlost` loses nothing.
10. Export file and string re-import identically.
11. `navigator.storage.persist()` requested after the first sleep; result in bug reports; WebKit 7-day eviction risk stated in the playtest brief; export encouraged.
12. Schema 1 already contains season state, effects and fill spots (ARCH §14), so 0.3 → first release build needs no ad-hoc patch.

## 7. Spikes S1-S4 (gate G0, end of week 2, may slip one week; ARCH §22 gates win)
Pass or fail is recorded with device, build stamp and numbers. A fail triggers the listed fallback, never a silent lowering of the bar.

### 7.1 S1 render/perf (~16 h; cut order: dither, codec comparison, skinned clones)
Full 80×64 greybox, planned prop density, **perspective** rig (orthographic only if perspective fails), silhouette + dither occlusion, one shadow map, IslaMaterial at full permutation, Mid tier, on iPhone Safari, low-end Android and desktop.
- Frame time, draw calls, triangles, download and time to playable per section 5.
- **Perspective tap accuracy:** 200 scripted taps on terrace edges, near every screen edge including the top quarter, at pitch 40° and 35°, phone zoom 9/12/16, landscape and portrait: **0 mis-picks**. The intended tile is computed from the tile centre jittered ±0.35 tile, so this tests picking maths. Report results per screen band (top / middle / bottom). If it fails: larger touch assist, then the ortho switch, then re-run.
- Occlusion: player never fully hidden (frames sampled every 250 ms); occlusion CPU ≤0.2 ms; dither GPU <0.5 ms on the mid phone; draw calls unchanged while fading; else silhouette only. Target ring always on top (D-021).
- Held-edge tint: 0 extra draws, ≤0.3 ms GPU on the low device, no seam, release tween rebuilds no chunks.
- Jar emitter: tint + 1 emitter inside the ambient ≤6 draws, ≤0.5 ms on the low device, no hitch >50 ms at start or expiry; else tint-only or cut (D-020).
- Shaders: first-frame hitch ≤50 ms after loading; IslaMaterial not slower than Standard; tier picked within 5 s.
- Stability: 10-min iPhone Safari soak, no reload or context loss; heap ≤150 MB; forced `WEBGL_lose_context` recovers.
- Screenshots for Sensei at **20°/25°/30° FOV** (D4; default 22° until he picks): diorama read plus top-of-screen mis-tap check at each.

### 7.2 S2 character kit (~6 h)
Procedural rigid-part chibi, skinned, idle/walk/tool timings in data. PASS: Sensei approves the look; walk, idle and one tool read at phone size; 8 actors ≤1 ms CPU on the low device; no AI-generated parts; **an expression set (eye swaps: open, closed, happy arc, wide, wet; 3 postures; head tilt) reads at the default zoom on a phone, each pair told apart by 3 viewers** plus one two-character Moment staging test (C6, D2). FAIL: CC0 rigged base, only after its licence is VERIFIED.

### 7.3 S3 touch controls (PT0, week 3)
Scripted task: walk to the plot, till 4 tiles, plant, water, harvest, one-handed, on testers' own phones, portrait and landscape. PASS: at most 1 wrong-tile action per tester; nobody asks for help; no page scroll, zoom, text selection or callout; works in at least one in-app browser. Record wrong-tile taps **per screen band**. Recommend ≥5 testers (3 is the ROADMAP minimum). FAIL: virtual stick + facing-tile action. **HoldRelease (O6) is in the pass bar:** ~0.8 s hold with a progress ring on a jar and a wendmill; cancels on move, release or drag; toggle mode works; hold-to-repeat stays on farm tiles and is never triggered by it (and vice versa); a tap never starts it; `-webkit-touch-callout: none`, `user-select: none`; ≤1 mistaken activation per tester. FAIL: toggle-only "let go" button.

### 7.5 0.2 smoke test (friend, 5 minutes, any phone or PC)
Build 0.2.1 "walking skeleton", top-down camera (D-041): you can walk and till soil, nothing else yet. The tag in the bottom-left corner reads `0.2 · <code>`; please send that code with anything you report.
1. **Open the link** in your normal browser. Within ~10 s you see your character from above, on the edge of a farm field, like a classic top-down farm game: the field's tiles are square, rows run left-right. Say if it took longer, or if anything flickered or went black.
2. **Phone: tap the grass** a few tiles away. The character walks there and a light ring marks the spot. Tap somewhere it cannot go (the sea, a house): it walks as close as it can and the ring wiggles. **PC:** do the same with left-click, then walk with **W A S D** or the arrow keys: W/up walks straight up the screen, D/right straight right (no diagonal drift).
3. **Tap a brown soil tile** on the field. The character walks next to it, swings a hoe, and the tile turns into dark furrows. Tapping the green crop bed or the grass does not till.
4. **Till a row:** press and hold on a soil tile, then slide your finger (or the mouse, button held) along the row. Each tile you cross gets tilled in turn; the view holds still while your finger is down. **PC:** stand next to soil and hold **E** (or Space) while you walk.
5. **Zoom:** pinch with two fingers (phone), the mouse wheel, or the + and − buttons: three steps. Check that a pinch never makes the character walk or till.
6. **Drag on grass** with one finger: the character follows your finger until you let go.
7. **Walk to the edge of the island** (the beach south of the village, or the far side of the field): the view stops at the map edge and never shows empty sky past the sea. **Walk behind a tree or a house** (north of it): it fades around you so you can still see your character.
8. **Turn the phone** between portrait and landscape: the character should stay easy to see (about 15 tiles across in landscape, 9 in portrait).
9. **Compare (one round only):** Test → "Camera: Stardew / Diorama" switches to the old angled camera and back. Tell us which you prefer and why.
**Tell us:** phone model and browser; did any tap do the wrong thing (which part of the screen); did the screen scroll, zoom by itself or select text; did the character ever get stuck; did a tree or roof ever hide your character; how did the camera feel (1-5).
**Pass bar (Architect, scripted):** `python3 -I tools/s4_capture.py [--bench]` passes every check in `docs/reference/s4-camera/smoke-stardew-k1-*.json` (tap-to-move, one Command per tap, tap-to-till, hold-drag till, pinch without walking; desktop: WASD along the screen axes, click-move, click till, hold E), no console errors, `taptest-stardew-k1.json` shows **0 mis-picks** at all three zoom steps in 844×390, 390×844 and 1280×720 (200 taps each), and `player-px-stardew-k1.json` shows the player **≥32 CSS px** tall at the default zoom in every viewport. Unit tests cover the projection inverse, the map-edge clamp and the WASD mapping. The `iso` variant is the comparison rig only. SwiftShader frame times are not phone numbers. (0.2's `tools/s3_capture.py` drove the iso rig and is kept for reference.)

### 7.6 0.3 round A smoke: the farming loop and save v1 (friend, 10 minutes, any phone or PC)
Build 0.3 round A: the farming loop with a **temporary debug HUD** (top-left: clock, what you hold, buttons; bottom-left: the hotbar). The real UI comes next round, so judge the loop, not the panels.
1. **Open the link.** You start on the meadow between the cottage (blue roof) and the farm field, at **Day 1 · 15:00**, holding 9 Turnip seeds.
2. **Tap a soil tile** on the field: the character walks over, tills it and plants a seed in one go. **Hold and slide** along a row (or hold E on PC) to do a whole row. Tap a planted tile again to water it (the soil darkens).
3. Tap the **Bed** button (or the cottage itself): the character walks to the door and the "Sleep until morning?" sheet opens; the clock stops while it is open. Sleep: a wake card says what grew. Unwatered turnips wait ("thirsty"), they never die.
4. Water again, sleep again: on **Day 3** the turnips are ready. Tap to harvest; "+1 Turnip" shows.
5. **Sell box** (the crate on the beach): put turnips in; they are paid when you wake. **Stall** (Wyn's shop): buy seeds; produce sold here is paid on the spot. Coins only show in these sheets, never on the screen.
6. **Close the tab and reopen it:** you are back where you were, same day, same crops. Save… → **Export save file** downloads an `.islasave`; **Import** puts it back.
7. Stay up: at 00:00 a line says it is late; at 02:00 you doze off and wake at home at 06:00, nothing lost.
**Tell us:** phone and browser; anything that took more than one try; did a sheet ever stay stuck; did reopening ever lose progress; did the day feel too short or too long (1-5).
**Pass bar (Architect, scripted):** `python3 -I tools/s5_capture.py` builds into `bench-out/s5-dist` and plays the whole loop with real taps/clicks in a fresh profile at **390×844 (touch, DPR 3)** and **1280×720 (mouse)**: start (Day 1 15:00, 50 coins, 9 seeds) → till + plant a 3×3 plot (desktop: one row by mouse hold-drag) → water → Bed → sleep sheet (clock held) → wake Day 2 (9 sprouts) → water → sleep → Day 3 all ripe → harvest 9 → sell box (no coins until dawn) → sleep → dawn payout 225 → stall buy 9 seeds (90) → reload restores day/coins/bag/crops/Almanac from IndexedDB → export → import gives the identical save → a newer-schema save is refused → Save… → Export downloads a schema-1 `.islasave`; no console errors. Every check and the state per step are in `docs/reference/s5-farm/smoke-<viewport>.json`, screenshots `<viewport>-NN-<step>.png`. `#art=placeholder` (`--art placeholder`) runs it on the placeholder renderers. Unit tests (`tests/unit/farm.test.ts`, `save.test.ts`) cover the clock (Day 1 15:00, rate from data, holds, 00:00 nudge, 02:00 doze, 7-day loop), CR-1..CR-7 and CR-9, the auto-tool verbs, the stall and sell box, the §14 Day-3 script, a full bag, dbg refusal outside dev, three-day determinism, export → import identity (Almanac included), resume mid-run, the frozen schema-1 fixture and the version/safety checks. Not covered yet: the hidden-tab hold in a real browser (unit-tested through `clockHold`), webkit, a real phone.

### 7.4 S4 licence ledger and the public-link gate (week 1; owner input)
- PASS (S4): every pack in the greybox and the 0.3 slice (WORLD §4, §11: nature, castle-low-poly, beach-2, noel, construction, golf) is **VERIFIED** in `LICENSES.md` (source URL, licence text saved, web redistribution and recolouring allowed); three.js and Draco notices present; banned-name grep clean. An entry alone is not a pass.
- **Public-channel CI gate:** every manifest pack has `licence` non-null and not `unknown`; `attributionRequired` packs have attribution text; every pack is in `credits.json`; casino-tagged models need `approved: true`; `beta` serves `noindex`.
- **Credits screen:** reachable from the title screen and pause menu; Playwright asserts every manifest pack plus engine/tool credits are listed with the LICENSES.md "Credits screen text".
- **G5 wider audience (manual):** the above, plus a title/name search re-run (itch.io, Steam, stores, a trademark database) and the result logged in DECISIONS.md (review C7).

## 8. Friend-playtest protocol
**Before:** one frozen build, one intake channel, a 2-3 question brief. Friend links use the `beta` channel with `noindex` until G5. Sensei picks the testers. The brief carries the line "This story touches on themes of loss and change" (D6, C5).
**Consent (shown before play and in the brief):** unfinished software, progress may be lost, export your save; the bug button sends build stamp, device/OS/browser, GPU, screen, last 200 log lines, last 200 commands and your save, with no names, accounts or contacts; testing is optional and can stop at any time; data deleted on request; anyone under 18 needs a guardian's OK; screenshots private unless the tester agrees.
**Script (20-30 min):** open the link from where you normally open links; play without help until you want to stop, thinking aloud if you can; move around, till, plant and water, sleep, harvest and sell, finish the first restoration; close the tab, reopen, check the farm.
**Core questions:** What did you think you were supposed to do? What confused you? Did anything feel like a chore? When did you go to bed each day? Would you play tomorrow (1-5)?
**Narrative discovery (0.3):** What did you find in the hedge? Whose do you think it is? What might "with T." mean? Did you notice the light on the hill, or the sprout drawn on things? What do you think happened on this island? *Observe:* found the keep unprompted before day 2 (target ≥3 of 5); linked the sprout doodle to the seed packets.
**Held-region edge (0.3):** What is going on past the snow line? Did the still snowflakes look deliberate or like a bug (ART §11.5)? Did you want to go there? *Observe:* attempts to walk into the edge; time spent looking at it; anyone reporting the frozen scene as a bug.
**Jar (if shipped):** What did the jar do? Did you plan where to use it? Would you use it again?
**Tone (D6):** How did that make you feel? Sad in a good way or a bad way? Did anyone feel like the bad guy? Did a keepday seem scary, or aware? Did Tamsin seem to choose, or get taken? Did you feel Pell was forgotten?
**v4 features:** Pocket: did the still room feel safe, odd or broken? Footprints: whose, and did you check the hollow? Vane: did you notice it, and did it replace a quest list? Almanac: did you read it, and would you want it later? Bottle this view: tried it, shared it? Hold to let go: did the ring make sense; any accidental holds?
**Collect:** device row, load time, crashes/reloads, wrong-tile taps by screen band, time to first harvest, pauses, discovery and edge observations, 1-5 rating.
**After:** triage within 48 h; ideas go to a suggestions list, never the bug list.

## 9. Bug-report template (the in-game button pre-fills starred fields)
```
Title:            [specific, e.g. "Crop disappeared after reload"]
*Build stamp, device / OS / browser / GPU / screen / DPR / tier, in-app yes/no, storage.persist: (auto)
Severity guess:   P0 / P1 / P2 / P3 (section 10)
What I was doing:
Steps to reproduce: 1.  2.  3.        Expected:        Actual:        Frequency: Always / Sometimes / Once
*Save export, last 200 log lines, last 200 commands, screenshot: (auto-attached)
```

## 10. Severity levels
| Level | Definition | Response |
|---|---|---|
| P0 | Crash, save loss or corruption, unrecoverable stuck state, security or licence breach | Stop the round, hotfix, regression test, release note |
| P1 | Blocks the core loop (cannot plant, sleep, harvest, sell, restore or tap targets) or fails a perf gate | Fix before the next friend build |
| P2 | Wrong but playable (visual glitch, bad hint, wrong text) | Scheduled |
| P3 | Polish or idea | Suggestion list |

## 11. Risk register (L = likelihood, I = impact)
| ID | Risk | L | I | Signal | Mitigation | Owner |
|---|---|---|---|---|---|---|
| K1 | Scope creep: full vision ~73 weeks (ROADMAP §2) | H | H | Non-slice tasks appear; phase slips twice | Option A baseline; V-04 Won't list; new system needs a DECISIONS entry naming what it displaces | Chief Architect + Sensei |
| K2 | Solo stall; 0.3 (~93 h with O1–O6) at weeks 8–9 is tight | H | H | No playable build for 14 days | Build every 2 weeks; rulings-v4 D7 cut order (dither → crop polish → audio → jar emitter, tint-only jar stays → Remember card to Inspect line); communicate weeks 8–9 | Sensei + Strategist |
| K3 | "Open-source" packs unverified, or recolour/redistribution forbidden | H | Crit | Ledger row has no source URL | S4 week 1; swap plan; public-channel CI gate | Sensei |
| K4 | Trademark exposure (cardboard, fall-guys, logos) | M | H | Banned name in `dist/` | V-09 exclusions; CI grep | Architect + QA |
| K5 | iOS memory, context loss, thermal throttling | H | H | Silent reload; fps drops after 5-10 min | S1 soak; DPR cap; context-loss rebuild; auto-drop | Architect |
| K6 | Save loss (eviction, in-app browsers) | H | Crit | "My farm is gone" | Section 6; export; backups; in-app banner | Architect |
| K7 | Touch mis-taps in perspective (top-edge tiles ~0.55×) | H | H | Wrong-tile actions in the top band | S1 per-band picks; S3 humans; scaled touch assist; landscape-tuned | Advocate |
| K8 | Player hidden by buildings; occlusion cost | M | M | Testers lose the character | Silhouette; dither only if gate passes; ring on top | Architect |
| K9 | Character/crop art mismatch; kit can't emote | M | H | Capsules at week 3; flat Moments | S2 incl. expression set; procedural crops; IslaMaterial | Artisan |
| K10 | Tone: grief and guilt (Tamsin, Wyn) too heavy for cozy | M | H | Testers call it sad in a bad way | Sensei decision; Tamsin's own wish; tone questions (section 8) | World Designer + Sensei |
| K11 | Clone perception ("Stardew in 3D"); signature jar cut from 0.3 | M | H | Testers say so in 10 min | Discovery and held edge in the first 5 min; tint-only jar instead of no jar | Advocate |
| K12 | Sim time bugs (backgrounded tab, rollover, 00:00-02:00) | M | M | Crops skip stages; effects expire early | Clamped tick; event-driven days; J-5 | Architect |
| K13 | Stale or mixed builds | M | M | "Works after hard refresh" | Hashed filenames; no service worker; version check | Architect |
| K14 | Playtest feedback chaos | H | M | Same bug reported 3 ways | Build stamp, bug button, one channel, frozen builds | QA |
| K15 | Owner cannot maintain AI-written code | M | H | Owner cannot explain an approved module | Small reviews; plain patterns; per-system notes | Chief Architect |
| K16 | Untrusted input (imports, names) | L | L | none | Schema validation; `textContent` | Architect |
| K17 | Cross-doc drift (council review X1-X20) | H | M | Code follows the wrong doc | V-11 owners fix before week 4; tests cite sources | Chief Architect |
| K18 | Season state bugs (duplicate release, lost held state) | M | H | Region flips back after an update | SE-1..SE-10 in schema 1 | Architect |
| K19 | Held light reads as a bug | M | M | Testers report a frozen scene | Suspended particles, slowed wind; edge questions (section 8) | Artisan |
| K20 | Title discoverability ("When the Moon Blooms") | M | M | Searches return the other game | Brimble in subtitle/OG; name check at G5 | Sensei + Scout |

## 12. Known issues
- **KI-1 (Minor, 0.2):** under SwiftShader (and any device below ~12 fps) the sim runs slower than real time, because a frame spends at most 5 steps of its 100 ms-clamped delta. Correct by design (no spiral of death); real phones at ≥30 fps are unaffected. Owner: Architect.
- **KI-2 (Minor, 0.2):** level changes are walkable only where a path or jetty tile meets the lower level (stand-in for authored ramp tiles, ARCHITECTURE §8). The south road edge is therefore one long stair to the beach. Owner: Architect / World Designer.
- **KI-3 (Minor, 0.2; closed in 0.2.1 for the default camera):** desktop (1280×720, zoom 20) worst frame is ~165k triangles on shadow-refit frames (~13k of them the shadow pass), over the 150k target; draws (77) are within budget. Phones: ≤98k. Owner: Architect. 0.2.1 top-down camera: worst frame 59k tris / 32 draws on desktop, ≤64k / 34 on phones (docs/reference/s4-camera); the iso comparison rig still shows 162k.

- **KI-4 (Minor, 0.3 round A):** the debug HUD is temporary: no text-size setting, sheets are plain DOM lists, the hotbar labels are text. Replaced by the real UI next round. Owner: Architect / Advocate.
- **KI-5 (Minor, 0.3 round A):** farm verbs other than till reuse the hoe-swing clip until their own clips land (timings in `data/actions.ts`). Owner: Artisan.
- **KI-6 (Minor, 0.3 round A):** the WORLD.md slice legend still places the frost bed at x 50, z 28-29; it moved to x 48 because the 0.2 Wendhouse tower stands on x 50. Owner: World Designer (doc update).

Earlier: none (no code). Pre-build blockers live in `LICENSES.md` (all packs UNVERIFIED), section 7 and the council review (`deliberation/v2/skeptic-review.md`), not as bugs. Update rule: every known issue gets an ID (KI-n), severity, build stamp, repro, owner and status; closed issues stay listed with the fixing change.
