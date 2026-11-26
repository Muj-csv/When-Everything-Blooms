## Skeptic Position — Isla Phase 1: project framing, risks and test strategy

Author: Skeptic (QA Engineer / Risk lead). Round 1. Evidence base: CLAUDE.md, session.md, 01-game-brief.md, 02-team-protocol.md, ASSETS.md, contact sheets (nature, beach-2, castle-low-poly, cardboard, fall-guys), and a direct look at `/home/claude/assets/` (licence search + GLB `asset` metadata scan).

**Core recommendation:** REFINE, not GO. Before any production code, shrink Phase 2–3 to one proven vertical slice. Then pass four time-boxed checks: iPhone Safari performance, a character pipeline, touch controls, and a licence ledger. Today the three biggest unknowns are the phone, the player character and asset rights. None of them is resolved, and each one can quietly kill the project.

**Key argument:**
The brief reads like a full Stardew-scale feature list: 10 candidate systems, 5 phases, PC and phone treated as equal. One student will build it in his spare time, on WebGL, with a 3D art set that has no characters, crops or terrain, and no known licences. Run a pre-mortem from six months out and the most likely failure is not a crash. It is this: the island renders nicely on a laptop, the farming loop is half-built, the iPhone build reloads itself after 5 minutes, friends lost their saves when they opened the link in a different browser, and the owner is fixing engine plumbing instead of playing his own game. Every piece of that story is visible today:
- **Licences.** I searched all 13 asset folders. There is no LICENSE, README or credit file for any of the 12 model packs, and none of the 677 GLBs has a `copyright` field. All were re-exported with Blender glTF I/O 5.2 or glTF-Transform, so the files cannot tell us where they came from.
- **Trademarks.** One pack is literally named after a trademarked game ("fall-guys"). The cardboard pack has three box-head characters: two carry Amazon branding, and all three look like a well-known licensed character design.
- **Platform policy.** "PC and phone equally" in a browser means "iOS Safari equally". WebKit's memory, storage-eviction and backgrounding behaviour are the hardest constraints on the whole project.

None of this is a reason to stop. It is a reason to prove the risky parts first, while they are still cheap to change.

**Risks if ignored:**
- **Licensing / distribution (High → Critical at public release):** Shipping a public link, even "just for friends", serves the raw `.glb` files to anyone who opens DevTools. Many store licences allow use inside a product but forbid redistributing source assets. Unknown licences plus a trademarked pack name plus Amazon logos could mean a takedown, or a forced art swap after months of work.
- **Mobile reliability / save loss (High):** iOS Safari kills WebGL tabs under memory pressure. WebKit can wipe script-written storage (localStorage and IndexedDB) for sites that have had no user interaction for 7 days. In-app browsers (Messenger, Discord) keep storage separate from Chrome and Safari. Friends will lose farms, and lost saves end cozy-game playtests faster than any bug.
- **Scope and solo burnout (High):** Without a written DO-NOT-BUILD list, the 10-system brief becomes a backlog that never empties. Each new system (villagers, seasons, decoration) brings an asset gap that the packs do not fill.

**Dependencies on other domains:**
- **Chief Architect / Gameplay Engineer:** keep the simulation separate from rendering and input. Pure TS state with a fixed tick and a seeded RNG, driven by commands, so it can be unit-tested headless (this also preserves co-op later at no extra cost). Use a versioned save schema with a migration chain from day one. Add a test hook (`window.__isla`) for Playwright.
- **Graphics Engineer:** per-tier render budgets (draw calls, triangles, texture memory, DPR cap, shadow map size), instancing for repeated props, and handling for `webglcontextlost`. Self-host the Draco decoder instead of loading it from the gstatic CDN.
- **UI/UX Designer:** a touch interaction model (tap-to-move vs joystick, how a tile gets targeted, cutaway for buildings that hide the player) that is tested with real thumbs, not just designed.
- **Asset Specialist:** a licence ledger (`LICENSES.md`: pack, source URL, licence text, proof of purchase, redistribution clause). Asset lint in CI covering scale, triangles and manifest integrity.
- **Game Designer / Creative Writer:** one sentence that says why this is not Stardew or Coral Island. The mystery hook, and possibly Sensei's interest in Filipino narrative and culture, is a creative call for Sensei.
- **Project Manager:** a vertical-slice milestone with a playable build every 2 weeks, a cadence for playtest rounds, and a single intake channel for bug reports.
- **Sensei (owner):** must supply licence sources and receipts. That cannot be inferred from the files.

---

## Appendix A — Risk register

Likelihood (L) and Impact (I): Low / Medium / High. Severity = combined judgement: Critical / High / Medium / Low.

| # | Risk | L | I | Severity | Early warning signal | Mitigation | Owner |
|---|---|---|---|---|---|---|---|
| R1 | **Scope creep.** The brief's 10 systems all become "Phase 4"; the slice never gets finished | H | H | **Critical** | Tasks for systems outside the slice appear before the slice loop works; a phase slips twice; TASKS.md grows faster than CHANGELOG.md | Written Scope Boundary with a DO-NOT-BUILD list (Appendix B). Any new system needs a DECISIONS.md entry that names what it displaces. Phase exit = a playable build, not a feature count | PM + Chief Architect; Sensei approves |
| R2 | **Solo-dev burnout / stall.** One part-time owner alongside school and other projects | H | H | **Critical** | No commit or playable build for 14+ days; time going to tooling, engine refactors or docs instead of gameplay; "I'll restart it properly" talk | Ship a playable build every 2 weeks, even a tiny one. Main branch always playable. Allow explicit "maintenance mode" pauses. Small wins first (walk, plant, see it grow). Keep the doc set lean: 9 source-of-truth files is heavy for one person, so TESTING.md and DECISIONS.md are the must-keeps | Sensei + PM |
| R3 | **Owner can't maintain AI-written code.** Bus factor; the owner's stated plan is "I find bugs and fix them" | M | H | High | Owner can't explain a module he approved; fixes need the agents every time; big multi-file PRs | Small PRs. Owner reads and approves each one. Prefer boring patterns over clever ones. Short "how this system works" note per system in ARCHITECTURE.md | Chief Architect |
| R4 | **No player character / villagers.** Critical asset gap; the "life sim" part has no bodies | H | H | **Critical** | Week 2 of Phase 2 with a capsule still standing in for the player; characters that look off-style next to the packs | 2-day spike (Appendix B, S2): procedural rig-less character (Pocket World `makeCharacter()` approach) vs CC0 rigged base vs AI 3D generation. Sensei judges side-by-side screenshots against the packs. Defer villagers until the player character passes | Asset Specialist + Graphics Eng |
| R5 | **No crops / terrain.** Farming is the core loop and none of it is supplied | H | H | High | Placeholder cubes still in the slice at the end of Phase 3; soil and water that look nothing like the packs | Procedural crops (4 growth stages, palette-atlas colours) and procedural ground/soil/water tiles with one shader. Build 3 crops only for the slice | Graphics Eng + Asset Specialist |
| R6 | **Style inconsistency.** Packs mixed, AI or procedural assets added, scale drift | M | M | Medium | A screenshot "looks like an asset flip"; objects at the wrong scale; saturated plastic (fall-guys) or photo-textured cardboard visible in the main game | Keep the exclusions already in ASSETS.md §7. One shared material override and colour grade. Scale only through the manifest. **Asset lint in CI**: bounding box × scale within the declared footprint ± tolerance, triangle cap, palette check. A golden "style board" screenshot that every new asset gets compared against | Asset Specialist + Graphics Eng |
| R7 | **AI-generated asset quality and consistency.** Topology, texture style and scale vary from run to run; unclear ownership terms | H | M | High | Generated meshes over ~10k triangles; embedded photoreal textures; each generation looks different; the provider's terms not read | Use AI generation only for one-off hero props, never for families (crops, characters) that must match each other. Post-process every output: decimate, swap in the palette texture, normalise scale. Log the prompt, model and terms in the ledger. Read the provider's commercial-use and ownership terms before shipping any output | Asset Specialist |
| R8 | **Asset licences unknown** (all 12 packs, plus candy-shop shader code and Pocket World code if reused) | H (unknown) | H | **Critical before public release** | No source or receipt for a pack; the licence says "no redistribution of source files" (a web build serves the raw GLBs) | `LICENSES.md` ledger per pack: source URL, licence text, date, receipt, redistribution and attribution terms. Until it is complete, playtest links stay **unlisted with a light gate** (password or private invite) plus `noindex`. Self-host Draco (Apache-2.0) and three.js (MIT) and keep their notices. Pin the three.js version (candy shaders target r186) | **Sensei** (only he knows the sources) + Asset Specialist |
| R9 | **Trademark / brand exposure:** a pack named "fall-guys"; Amazon logos on the cardboard boxes; box-head characters that resemble a known licensed design | M | H | High | Any fall-guys or cardboard model appears in a build; internal or file names leak into the shipped manifest | **Do not ship any cardboard-character model** (all 3, not just the 2 with logos). Rename and re-ID anything kept from fall-guys (the manifest already maps clean IDs) and keep it out of the slice entirely. No "Fall Guys" string anywhere in shipped files or paths. Add a CI grep for banned names in `dist/` | Asset Specialist; CI by QA |
| R10 | **Mobile performance and memory (iOS Safari).** Tab reloads or the WebGL context is lost; thermal throttling; long Draco decode on load | H | H | **Critical** (phone is a "both equally" target) | Page reloads silently on iPhone; FPS drops after 5–10 minutes (heat); first load over 10 s on mobile data; heap keeps growing | Spike S1 before committing to the world size. DPR cap (≤2, 1.5 on mobile), one shadow map (≤1024 on mobile), InstancedMesh for vegetation, dispose on zone change, decode Draco in a worker, stream zones. Handle `webglcontextlost`/`restored`. **Autosave on `visibilitychange`/`pagehide`** (`beforeunload` is unreliable on iOS). Performance HUD in dev builds | Graphics Eng + QA |
| R11 | **Touch controls in fixed isometric 3D:** fat-finger tile picking; the player hidden behind buildings; tap-to-move fighting tool use; on-screen UI covering the play area | H | H | High | Testers mis-till adjacent tiles; complaints about "it went the wrong way"; one-handed play impossible; accidental zoom or scroll of the page | Spike S3: tap-to-move plus a context action button acting on the facing tile, with a tile highlight before the action commits; a virtual joystick as the alternative. Building cutaway or fade. `touch-action: none` on the canvas. Detect pointer type with Pointer Events and `matchMedia('(pointer: coarse)')`, **not the user-agent string** (iPadOS reports itself as a Mac). Safe-area insets | UI/UX + Gameplay Eng |
| R12 | **Save corruption or loss:** quota errors, a crash mid-write, WebKit's 7-day eviction, private mode, two tabs writing at once, in-app browser storage that is cut off from the real browser, schema changes between builds | H | H | **Critical** | Bug reports saying "my farm is gone"; parse errors on load; a save from build N won't load in N+1 | Versioned schema (`saveVersion`) with a migration chain, tested against fixtures. Write to a temp key, verify, then swap; keep 3 rotating backups. Validate on load and never overwrite a save from a newer version. IndexedDB over localStorage for size and to avoid blocking the main thread. Request `navigator.storage.persist()`. **Export/import save as a file or string from day one.** Use BroadcastChannel or a lock so only one tab writes. Show "open in Safari/Chrome" when the page is running inside an in-app browser | Chief Architect + Gameplay Eng; QA owns the fixtures |
| R13 | **Simulation time bugs:** a backgrounded tab returns with a huge frame delta; crops skip stages; day rollover off by one; floating-point money | M | M | Medium | Crops jump stages after switching apps; inconsistent harvest counts | Fixed-step sim with a clamped delta; game days advance only on in-game events (sleep or clock), never on wall time. Integer currency. Seeded RNG. Unit tests (Appendix C) | Gameplay Eng |
| R14 | **"Feels like a Stardew clone"** (and island-restoration overlaps Coral Island, Animal Crossing, Dinkum) | H | M | High | Friends describe it as "Stardew but 3D"; UI layout, calendar or cast that mirror a reference; the mystery is not visible in the first 10 minutes | A one-sentence differentiation hook, decided by Sensei. The mystery and restoration should be **in the slice**, not deferred: one ruin, one clue, one restored structure. Original UI layout. Check names against references | Game Designer + Creative Writer; Sensei decides |
| R15 | **Friend-playtest feedback chaos:** reports scattered across chats; no build ID; can't be reproduced; feature requests mixed in with bugs; the owner reacts mid-round | H | M | High | The same bug reported 3 ways; "it broke" with no device or steps; fixes that break other things during a test week | Build ID shown on screen and stored in the save. In-game "Report bug" button that bundles build, device, GPU, last 200 log lines and the save export. One intake channel. A round brief with 2–3 focus questions. Freeze fixes during a round except P0. Triage labels P0–P3 | QA + PM |
| R16 | **Stale or mixed builds:** CDN or service-worker caching serves old JS against new assets or saves | M | M | Medium | Errors only for some testers; "works after hard refresh" | Hashed asset filenames (Vite default); no service worker until it is needed; build ID check against `/version.json` with a "new version, reload" prompt | Chief Architect |
| R17 | **Load size and time:** 677 Draco GLBs (~29 MB of raw packs) plus decoder plus textures | M | M | Medium | Initial payload over 15 MB; time to playable over 8 s on mobile data | Curated subset only (ASSETS.md §7). Budget enforced in CI. Lazy-load zones. Merge static props into chunk meshes at build time | Graphics Eng + Asset Specialist |
| R18 | **Over-architecting for co-op:** networking abstractions slow down a single-player slice | M | M | Medium | Talk of netcode, authority or rollback during Phases 2–3 | Do only the cheap insurance: command-driven pure simulation, serialisable state. No networking code before a co-op phase is approved | Chief Architect |
| R19 | **Untrusted input in a static game:** save import strings, player-entered names | L | L | Low | — | Schema-validate imported saves (reject unknown keys and `__proto__`); render user text with `textContent`, never `innerHTML` | Gameplay Eng |
| R20 | **Accessibility on small screens:** crop states shown only by colour; tiny text; motion | M | L | Low–Medium | Testers can't tell watered from dry soil | Shape or icon cues as well as colour; minimum text size on phone; reduced-motion option | UI/UX |

### Cascade (top chain)
```
iOS memory pressure (R10)
  ├── WebGL context lost / tab reloaded
  │     └── unsaved progress lost → if no autosave-on-hide (R12) → "my farm is gone"
  │            └── friend quits playtest → feedback pool shrinks (R15) → motivation hit (R2)
  └── perf HUD + soak test would catch it before friends do (Appendix C gates)
Unknown licence (R8) discovered late
  └── forced art swap → style rework (R6) → slice delayed → burnout risk (R2)
```

### Rollback / reversibility checklist
- [ ] Every friend build is a tagged, immutable deploy (Vercel preview URLs), so rollback means re-pointing the alias.
- [ ] Save migrations are forward-only, but load keeps the pre-migration backup for one version.
- [ ] Dev-only feature flags (`?flags=`) gate unfinished systems instead of half-merged code.
- [ ] Asset exclusions are enforced by the manifest plus a CI grep, not by memory.

---

## Appendix B — PRISM validation (Quick Mode: personal, long-term project)

```
╔══════════════════════════════╗
║        GUNDAM PRISM          ║
║  PRE-BUILD VALIDATION REPORT ║
╚══════════════════════════════╝
MODE:            QUICK (personal project; run by Skeptic without an owner interview, so it uses existing interview answers)
PROBLEM:         Owner wants his own cozy 3D island game, playable by friends via a link, built and polished over time.
PRIMARY USER:    Sensei himself, then ~5–10 friends on mixed devices (device mix not yet known).
CURRENT ALTS:    Stardew Valley, Fields of Mistria, Coral Island, Animal Crossing, Dinkum (island restoration is a crowded space).
CORE GAP:        Not yet stated. Candidate: "restore a forgotten island whose mystery is revealed through what you rebuild"
                 (+ optional cultural identity). Sensei decides.
CORE MECHANISM:  Explore → gather → farm/craft → restore a ruin → unlock a clue/area (from the concept sketch).
EVIDENCE:        Owner motivation (Tier A, first-hand) is enough for a personal project. Asset licences are unknown (Tier: none).
FEASIBILITY:     prototype: likely on desktop, NOT yet shown on iPhone Safari or with touch.
                 "production" (stable public link): blocked on licences + save robustness.
BIGGEST RISK:    Scope × solo capacity, with mobile parity and the character gap as the two technical cliffs.
```

**Validation gates**
| Gate | Result | Reason |
|---|---|---|
| Problem | PASS | For a personal project, "I want my own game" is a valid problem. |
| User | NEEDS EVIDENCE | "Phone and PC equally" plus "friends" is the user, but which phones? Survey the friends' devices before setting budgets. |
| Differentiation | NEEDS EVIDENCE | The restoration-island concept overlaps several shipped games; the mystery hook is not defined yet. |
| Feasibility | NEEDS EVIDENCE | Desktop slice is feasible. iPhone performance, touch controls and the player character are unproven. |
| Evidence | FAIL → fixable | Licence and source of all 12 packs unknown; trademark-named content present. Blocks public release, not prototyping. |

**VERDICT: REFINE.** One focused round of spikes plus paperwork away from GO. Required refinements, all decided or proven before Phase 2 production code is approved:

1. **Scope Boundary (required).**
   - CORE MECHANISM: walk an island, farm a plot, use the harvest to restore one ruin, which reveals one mystery clue.
   - MUST HAVE (vertical slice): one island zone (about 40×40 tiles); player character; 3 crops; hoe, watering can, harvest; sleep and day rollover; a 2-slot inventory bar plus a backpack; 1 shop or sell box; 1 restoration project with a visible build-up stage (construction props); 1 clue; save/load/export; PC and touch input; build ID; bug-report button.
   - SUPPORTING: day/night tint, ambient audio, 2 extra crops.
   - DEFERRED: seasons (tint first, systems later), fishing, crafting tree, animals, decoration, festivals.
   - DO NOT BUILD YET: villagers or relationships, dialogue system, house interiors, co-op/networking, achievements, PWA/service worker, procedural world generation, a settings menu beyond volume and quality.
   - FIRST PROOF: on Sensei's phone and on a laptop, open the link, walk, till, plant, water, sleep, see growth, close the tab, reopen the next day, and the crop is still there.
2. **Spike S1, mobile performance (2 days).** Test scene: the 40×40 slice island with ~300 instanced pack props, one shadow map and the real material override, running on an iPhone (iOS 17+) and a low-end Android. Pass bar: ≥30 fps median, no context loss or reload during a 15-minute soak, time to playable ≤8 s on throttled 4G. Fallback: smaller zones plus streaming, lower DPR, no shadows on mobile. If that still fails, downgrade the phone from "equal" to "supported", which is a decision for Sensei.
3. **Spike S2, character pipeline (2 days).** Player character with idle, walk and one tool action that reads as the same world as nature/beach/castle. Pass bar: Sensei picks it out of a side-by-side contact sheet as matching the style. Fallback order: procedural rig-less character, then a CC0 base, then AI generation with heavy post-processing.
4. **Spike S3, touch controls (1 day, after S1).** Three friends each do a scripted task on their own phones: walk to plot, till 4 tiles, plant, water, harvest. Pass bar: ≤1 wrong-tile action per tester and no request for help. Fallback: virtual joystick plus a facing-tile action.
5. **Licence ledger before the first shared link.** Sensei supplies the source and licence for all 12 packs. Ship nothing from cardboard-character-01/02/03. Keep fall-guys content out of the slice and strip its name from everything shipped. Until the ledger is green, links stay unlisted and gated.
6. **Differentiation sentence.** Sensei approves one line saying why this island is not Stardew or Coral Island. The mystery must appear in the slice.
7. **Save contract** written in ARCHITECTURE.md before gameplay code: version field, migrations, backups, export/import, one tab as writer, autosave on hide.

---

## Appendix C — Testing strategy (one developer, browser game)

**Principle:** test the simulation hard, test the rendering lightly, test the device by hand. A canvas can't be asserted through the DOM, so the game exposes a **test hook** (`window.__isla`, enabled by `?test=1`) with `getState()`, `dispatch(cmd)`, `ready` promise, `fps()`, and a seeded `?seed=` param. All game logic lives in pure TS modules under `systems/` with no three.js imports, so they run in Vitest under Node.

### Pyramid
| Layer | Count (slice) | Run time | Tooling | Mock strategy |
|---|---|---|---|---|
| Unit | ~120–200 | <5 s | Vitest | Nothing in the sim is mocked; fake clock and seeded RNG are injected |
| Integration | ~15–25 | <30 s | Vitest (Node) | Real asset files; storage via `fake-indexeddb` (new dev dep, needs a DECISIONS.md entry) |
| E2E smoke | 6–8 | 1–3 min | Playwright (Chromium headless with SwiftShader; WebKit project for a quick check) | None; drives the real build through the test hook plus keyboard and touch |
| Manual device | per build | 15–20 min | Checklist below | — |

Note: Playwright's WebKit is **not** iOS Safari. It catches API gaps, not memory kills. Real-device testing is not optional.

### Unit: must test (≥90% branch coverage on `systems/` and `save/`)
- **Time/calendar:** day rollover at sleep and at the forced-sleep hour; clamped delta after the tab is backgrounded (simulate a 10-minute gap: at most one tick of catch-up).
- **Crops:** plant → stage transitions; watered vs unwatered day; harvest yield with a fixed seed; harvesting before mature is a no-op; planting on untilled or occupied tile is rejected; regrowing crops; tile cleared after harvest.
- **Inventory:** add to an existing stack; overflow into a new slot; max stack; full inventory returns a "didn't fit" result and **loses nothing**; remove more than held is rejected; unknown item ID rejected; zero or negative quantities rejected; split and merge; move between slots; **crafting and buying are atomic** (inputs consumed only if the output fits and the money is there).
- **Economy:** integer money; buy with exact funds; sell price table lookups.
- **Grid/placement:** world ↔ tile conversion at the edges; footprint overlap; out-of-bounds; collision lookups.
- **Restoration project:** contributions accumulate, completion fires exactly once, and the state survives save/load.
- **Save:** round trip `deserialize(serialize(s)) ≡ s` (property-based if fast-check is approved, otherwise table-driven); **migration chain tested against committed fixtures `fixtures/saves/v1.json … vN.json`, each loaded into the current version** (a new fixture is added in the same PR as any schema change); corrupted JSON falls back to the newest valid backup; a save from a newer version is refused and not overwritten; quota-exceeded produces a user-facing error and keeps the old save; import validation rejects unknown keys and `__proto__`.
- **Data tables:** every referenced item, crop and asset ID exists; every crop has 4 stages; every manifest entry has a scale and a footprint.
- **Determinism:** the same seed plus the same command list gives the same state hash after 10 in-game days.

### Integration (Node)
- **Asset lint** (runs in CI on every manifest change): every manifest path exists; GLB parses and Draco decodes; triangles ≤ cap per category; bounding box × scale within footprint ± 20%; no banned names (`fall-guys`, `amazon`, `cardboard-character`) in IDs or paths; texture size ≤512² unless an exception is logged.
- **Save store:** IndexedDB adapter write-verify-swap; 3-backup rotation; two simulated tabs (only one gets the writer lock).
- **Bundle budget:** `dist/` JS ≤ agreed KB (gzip); initial asset set ≤ 15 MB.

### E2E smoke (Playwright, every PR plus before each friend build)
1. **Boot:** page loads with `?test=1&seed=1`; `__isla.ready` resolves in ≤20 s in CI; **zero console errors**; build ID visible.
2. **Island loaded:** scene object count > 0 and the player spawned at the expected tile.
3. **Move:** keyboard input moves the player N tiles; collision blocks walking into a rock.
4. **Farm loop:** till, plant, water, sleep; crop stage advances; inventory shows the seed consumed.
5. **Save/reload:** save, `page.reload()`, state hash equal; export string, import, equal.
6. **Legacy save:** inject the oldest fixture; game loads and migrates without errors.
7. **Mobile emulation:** iPhone device profile with touch; tap-to-move reaches the target tile; the action button works; no page scroll or zoom.
8. **Background:** emit `visibilitychange` → hidden; an autosave was written.
Keep screenshot diffs to 1–2 golden frames (title and spawn), with tolerance. Anything more becomes flaky noise for one person to maintain.

### Quality gates
- **Pre-commit:** `tsc --noEmit`, ESLint, Vitest on changed files.
- **CI (GitHub Actions, free tier):** full unit + integration, asset lint, build, Playwright smoke (Chromium), bundle budget, banned-name grep on `dist/`.
- **Before each friend build (manual, about 20 minutes):** T1 device checklist plus a 15-minute iPhone soak with the perf HUD on; play the FIRST PROOF path end to end; confirm the save from the previous friend build migrates.

### Performance gates (starting values, recalibrated after spike S1)
| Metric | Desktop (integrated GPU) | Mid/low phone |
|---|---|---|
| Median FPS / 1% low | ≥60 / ≥45 | ≥30 / ≥24 |
| Draw calls per frame | ≤300 | ≤120 |
| Triangles on screen | ≤500k | ≤200k |
| GPU texture memory (est.) | ≤256 MB | ≤128 MB |
| JS heap after 15 min | stable (≤ +10% drift) | stable (≤ +10% drift) |
| Time to playable | ≤5 s on broadband | ≤8 s on throttled 4G |
| Long frames (>100 ms) during play | 0 outside zone loads | 0 outside zone loads |

### Device matrix for friend tests
Run a device survey of the friends first (model, OS, browser, and whether they open links from Messenger or Discord).

| Tier | Devices | When |
|---|---|---|
| T1 (every friend build) | Windows laptop Chrome; Sensei's own phone; **at least one iPhone on Safari** (every iOS browser is WebKit) | Every build |
| T2 (every playtest round) | Low-end Android (≤4 GB RAM, Chrome); desktop Firefox; iPad Safari (reports itself as a Mac); macOS Safari if available | Each round |
| T3 (best effort) | Samsung Internet; **in-app browsers (Messenger/Facebook, Discord)**, mainly to confirm the "open in browser" prompt and that saves aren't silently stranded there | Each round, quick check |

### Playtest round protocol
- One build per round, frozen (P0 hotfixes only); 2–3 focus questions per round (e.g. "Did you know what to do after waking up?").
- One intake channel. Triage within 48 hours into P0 (crash or save loss), P1 (blocks the loop), P2 (wrong but playable), P3 (polish or idea). Ideas go to a separate "suggestions" list and never into the bug list.
- Every bug fix that closes a P0 or P1 adds a regression test (unit if it was simulation, E2E if it was flow).

### Bug report template (the in-game button pre-fills the starred fields)
```
Title: [short, specific — "Crop disappeared after reload"]
*Build ID:        (auto)
*Device / OS / browser: (auto: UA, platform, GPU renderer, screen, DPR)
*In-app browser?  (auto-detected yes/no)
Severity guess:   Crash / Lost progress / Can't continue / Looks wrong / Idea
What I was doing: 
Steps to reproduce: 1. … 2. … 3. …
What I expected:  
What happened:    
How often:        Always / Sometimes / Once
*Save export:     (auto-attached)
*Last 200 log lines: (auto-attached)
Screenshot/video: 
```
Privacy: the report collects no personal data beyond device info. Tell testers what gets sent.

### Coverage targets
| Area | Target | Why |
|---|---|---|
| `systems/` (sim, crops, inventory, economy, time) | 90% branch | Core rules; pure and cheap to test |
| `save/` (serialize, migrate, store) | 95% branch | Save loss is the #1 cozy-game trust killer |
| `data/` validation | 100% of tables checked | Catches typos before players do |
| `ui/`, render, input glue | No line target; E2E plus manual | Testing canvas output by line coverage is low value |

### Initial TESTING.md known-issues seeds (from this audit)
- KI-1: Licences unknown for all 12 packs (blocks public release).
- KI-2: cardboard-character-01/02/03 must never ship (branding and design resemblance).
- KI-3: The "fall-guys" pack name must not appear in shipped files.
- KI-4: Candy shaders target three r186, so pin three.js and test them on upgrade.
- KI-5: Draco decoder must be self-hosted.
