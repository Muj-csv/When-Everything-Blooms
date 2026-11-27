# Independent review: Phase 2 (S1 real assets + S2 v2 characters)

Reviewer: Skeptic (independent; did not build any of this). Date: 2026-11-28. Scope: commits 34cbd9f, 2a69c23, a294c10 on top of 19a2932.
Everything below was run or measured by me in this session unless it says "not verified". All render numbers come from **headless Chrome + SwiftShader on a cloud box**. They are not phone numbers. Draws, triangles, bytes and layout are valid; frame times are not.

## Verdict

**SHIP-TO-OWNER-PHONE.** The build is fine for Sensei's own device test (LAN or a private preview he alone opens). Typecheck, lint, tests and both builds pass. Boot is clean apart from a favicon 404. The phone budgets hold on normal frames, and every shipped model traces to a real pack file.

**FIX-FIRST before the link goes to friends.** Two things block a friend link:
- **F1, licence rules:** the project's own rules forbid a friend link with unverified packs (LICENSES.md rules 1-2, TESTING §1.6 and §8).
- **F2, a UI defect:** on a phone, the "Test" pill covers the zoom-in button.

F3 and F5 would also embarrass him in front of friends. All four are small fixes.

## Commands run (results)
| Command | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint src` | exit 0 |
| `npm test` | 4 files, **30/30 passed** |
| `npm run build` (prod → `dist/`) | OK. 55 modules. Writes `index.html` + `character.html` |
| `npm run s1:build` (test mode → `bench-out/dist/`) | OK |
| Headless loads: prod and test, at 844×390 and 390×844 (DPR 3, touch) and 1280×720 | ready in 2.5-3.2 s locally. Scripts are in `/tmp/rv/run1-4.py`, raw output in `/tmp/rv/run1.json` and `/tmp/rv/bench.json` |

## Findings, ranked

### F1 (High, blocks the friend link): every shipped pack is UNVERIFIED and the build has no attribution
- **Manifest:** `public/assets/manifest.json` gives `licence: "UNVERIFIED"` for all 7 shipped packs.
- **Ledger:** in `LICENSES.md`, every pack row is blank and UNVERIFIED.
- **Built output:** `dist/` contains no credits or attribution text. I grepped it, and `src/` has no Credits UI.
- **What the rules say:**
  - LICENSES.md rule 1 says only dev previews may use UNVERIFIED packs.
  - Rule 2 says friend links are the `beta` channel, which is a public channel. It adds "a link shared only with friends is still public once forwarded; until G5 a missing row means the pack leaves the build".
  - TESTING §1.6 and §8 say the same.
- **Result:** under the project's own rules, a friend link today would break the ledger.
- **Fix, either of:**
  - (a) Sensei records a source URL and licence for the 7 packs: nature, castle-low-poly, beach-2, noel, construction, golf, street-furniture. He declared them open source (D-028), so this is mostly copy and paste.
  - (b) Sensei logs a DECISIONS.md entry accepting an unlisted preview link for named testers until a set date. This is his call, not an engineering one.

### F2 (High, embarrassing and easy): the "Test" pill covers the "+" zoom button on every viewport
- **Evidence:** `document.elementFromPoint` at the centre of "+" returns the **Test** button at all three viewports:
  - 844×390: "+" is at [790,336,44,44]; Test is at [773,343,63,39].
  - 390×844: "+" is at [336,790]; Test is at [319,797].
  - 1280×720: the same overlap.
- **Screenshot:** `/tmp/rv/prod-844x390.png`, bottom right.
- **Cause:**
  - The zoom box in `src/render/s1App.ts:382` is `right:10px; bottom:10px; z-index:5`.
  - The test menu in `src/main.ts:76` (`testMenu`) is `right:8px; bottom:8px; z-index:10`.
- **Effect:** there is no pinch handler (I grepped `src/`), and `touch-action:none` is set. Once a phone player taps "−", they cannot zoom back in without reloading. Desktop still has the wheel and the +/= key.
- **Fix:** move the test pill, for example to the top right.

### F3 (Medium-High): most Test-menu buttons do nothing in the production build
- **Cause:** `src/render/flags.ts:23` does `if (!dev) return f`, so prod honours only `bench`, `grey` and `label`.
- **Affected buttons:** "Run tap test", "Play the Exhale", the FOV 20/22/25/30 buttons and "Pitch 35°" (`src/main.ts:91-93`). Each one reloads with a hash and then shows the default view.
- **Verified:** in prod I clicked "Run tap test". The hash became `#taptest=1`, the page reloaded, and nothing ran: no result box, same image (`/tmp/rv/prod-after-taptest-click.png`). `window.__isla` is undefined in prod, which is correct.
- **Fix:** deploy the `--mode test` build (`npm run s1:build`) for the test link, or show only the working items in prod. Otherwise Sensei's FOV comparison on his phone silently compares 22° with 22°.

### F4 (Medium): the reports under-state draw-call peaks; the triangle claims hold
I ran the same 20 s bench path twice per viewport, test build, `window.__isla.bench(20)`.

| Viewport | Normal frame draws / tris | In-path median draws | **In-path worst draws** | In-path worst tris | Synthetic refit frame | Refits / shortest gap |
|---|---|---|---|---|---|---|
| 844×390 touch, DPR 1.5, zoom 12 | 46 / 70,943 (and 71,597) | 45 | **94** (both runs) | 89,395 | 79 / 76,637 (and 77 / 76,825) | 12 / 628 ms; 11 / 631 ms |
| 1280×720 mouse, zoom 20 | 56 / 117,617 | 75 | **126** (both runs) | **161,987** (both runs) | **91** / 123,461 | 8 / 981 ms; 8 / 1,096 ms |
| 390×844 touch, DPR 1.5 (not in the report) | 39-40 / 98-101k | 51 | 91 | 110,504 | 68-69 / 102-104k | 10 / ~810 ms |

- **"Worst single frame 162k" holds.** I reproduced 161,987 exactly. It is desktop only, 8% over the 150k target. Phone worst frames are 89k (landscape) and 110k (portrait).
- **"Draws 91 vs 80":** 91 is the *synthetic* refit frame. The worst frame on the actual path is **126 on desktop and 94 on the phone viewport**. Both are over the 80 target and under the 150 cap. The committed JSON already holds these numbers (`docs/reference/s1/bench-desktop-swiftshader*.json`, `steady.callsMax` = 94 and 126). The S1-REPORT round-2 table leaves them out and marks phone draws as within budget.
- **Fix:** report `callsMax`. Find out why a path frame exceeds the synthetic refit frame; the likely cause is the refit-margin instance set landing in the main pass on that frame. The auto-drop safety net (D-022) does not exist yet.
- **Unchanged and OK:** programs 14; JS heap 13.8-19.7 MB; CPU p50 about 2 ms.

### F5 (Medium): spike leftovers that friends will see
- **Build stamp:** a stamp is always on: "When Everything Blooms · S1 spike · pack models (licences UNVERIFIED) · production · 2026-11-27T16:02:36Z" (`src/main.ts:31`). In portrait it runs under the zoom buttons (`/tmp/rv/prod-390x844.png`).
- **Jar-fx demo:** it auto-plays in prod, tinting a frosted 5×5 square under the spawn point at 3 s and again every 20 s (`src/render/s1App.ts:296`). `fx=0` is honoured only in dev (`flags.ts:26`). The white square is visible under the player in `/tmp/rv/prod-844x390.png`.
- **Console:** one console error on every boot, a favicon 404. TESTING §1.3 says "no console errors".
- **Sourcemaps ship:** `vite.config.ts` has `sourcemap: true`, which puts 3.7 MB of `.map` files in `dist/` with the full TypeScript source and comments.
- **Lab page ships:** `dist/character.html` (the S2 lab) is part of the prod build.
- **Unused decoder copies:** `dist/assets/` carries a second, unused Draco set (`draco_decoder-*.js` 719 KB, `.wasm` 286 KB and 192 KB, two wrappers). It comes in through `DRACOLoader`'s default `new URL(...)` paths. At runtime only `/draco/` was requested (network log), so this is deploy weight only. `dist/` is 6.6 MB in total.

### F6 (Medium): docs contradict D-039 about the hushbill
- `LICENSES.md` rule 3 still lists noel "penguins" as **excluded whatever the licence**.
- D-039 ships `noel/penguin-02.glb` as `hushbill` (curation; visible in `/tmp/rv/read-snow-844x390.png`).
- It also ships un-tinted: there is no `content/atlas-remaster.ts`, although D-039 says "re-tinted".
- **Fix:** update rule 3, and record the un-tinted state as known.

### F7 (Medium): player readability in portrait is weak; landscape is OK
- **Setup:** test build, `?fx=0&nohud=1&x=..&z=..`, default zoom (12 tiles), DPR 3. Shots are in `/tmp/rv/read-*-844x390.png` and `read-*-390x844.png`, with contact sheets `/tmp/rv/sheet-landscape.png`, `/tmp/rv/sheet-portrait.png` and `/tmp/rv/player-crops-landscape.png`.
- **Can I find the player in 2 s?** Yes, in every shot. The camera keeps the player near the screen centre, and the player is the darkest, ink-outlined object.
- **Size:** about **31 CSS px tall at 844×390**, but only about **17 CSS px at 390×844** (bounding box of the dark pixels, about 51 device px at DPR 3). That is S1 finding 3 again: portrait solves from the 12.2° horizontal FOV.
- **Contrast:** I compared the median of the player's dark pixels with the median of the surrounding ground. This is a crude, luminance-only measure.

  | Ground | Contrast (landscape and portrait agree) |
  |---|---|
  | Soil | 5.4:1 |
  | Grass/path | 7.2-7.9:1 |
  | Sand | 9.5-9.6:1 |
  | Open snow | 10.4-10.7:1 |
  | Snow among pines | 5.7:1 |
  | Behind the blue Keeper's Cottage roof | 2.9:1 (landscape) / 4.8:1 (portrait) |

- **Roof case:** the local dither still opens a readable window around the player, but this is the weakest case. The measurement there is contaminated by dark roof pixels.
- **Not covered:** dusk, night and season grades; there is no day-night cycle yet.
- **Suggestion:** Sensei should judge portrait on his own phone. If 17 px is too small, try phone zoom step 9 in portrait.

### F8 (Low-Medium): the eslint sim bans have gaps, and there is no sim to protect yet
- **Probe:** I piped a file into `eslint --stdin --stdin-filename src/world/__probe.ts`.
  - Caught: `Math.random`, `Date.now`, `import 'three'`.
  - Not caught: `new Date().getTime()`, `globalThis.performance.now()`, `crypto.getRandomValues` and `import ... from '../render/packProps'`. The last one pulls in three.js indirectly.
- **Scope:** `content/` (imported by `world/`) is outside the ban scope.
- **Current code:** `src/core` holds only `rng.ts`. `src/systems`, `src/save`, `src/ui` and `src/input` are empty. A grep of the sim folders finds no `Math.random` or `Date.now`. `world/props.ts` uses the seeded `createRng`. So the split holds, but only because almost nothing is on the sim side yet.
- **Before the farming loop lands, add:**
  - `new Date` and `crypto` to the bans.
  - `no-restricted-imports` for `**/render/**` and `**/ui/**` from sim folders.
  - lint coverage of `content/`.

### F9 (Low): small claim and hygiene items
- **Icon count:** S2-REPORT says "From the pack files (19)", but its own table lists 18 (17 shipped + the quarantined gift). The other counts check out: 25 icons, 17 from packs and 8 kit-built. Every pack icon traces to an existing file; I checked with `os.path.isfile` on `/home/claude/assets/<pack>/<pack>/<model>`.
- **Greybox in prod:** the code-modelled trees, houses, fences and rocks (`src/render/props.ts:24-60`) ship in prod as the fallback and behind "Greybox props (compare)". They are re-models in spirit (D-037). That is acceptable as a fallback, but they should not sit in a friend-facing menu.
- **Dead helpers:** the kit no longer calls `geo.ts`'s sphere, box and capsule helpers (I grepped `kit.ts` and `items.ts`: 0 uses). They are dead v1 code. The kit still has no unit tests (S2 open issue).
- **No CI:** there is no `.github/`. The size gate, the banned-name grep on `dist/` and the Playwright smoke (ARCH §18, TESTING §1.7) are manual today. I ran the grep by hand (below).
- **Candy-shop:** its exclusion comes from ART_DIRECTION §8 ("Conditional: needs a DECISIONS.md entry"), not from DECISIONS.md. Its `candy-pot.glb` and medieval-dungeon's `urn-01..04.glb` may be jar-like. The kit-built weather jar is defensible, but Sensei should look once (D-037: "nothing a pack already has is re-modelled"). I did not render them.

## D-037 checks (question 1): pass
- **Curated models:** all **55** curated models (54 placed + `lantern` as Corwin's attachment) resolve to exactly one real file `/home/claude/assets/<pack>/<pack>/<file>`.
  - Script: `/tmp/rv/trace.py`, which reads the GLB JSON headers as data only.
  - Raw triangle counts equal the manifest `tris` for every model.
  - Manifest and curation match one to one.
- **No re-models:** in pack mode, the only code-built props are crops (`asset === null`, `src/world/props.ts:79`; `s1App.ts:99`). The catalog of the 9 scanned packs has no hoe, watering can, jar or turnip, so the kit items do not duplicate a pack model, apart from the candy-pot/urn question in F9.
- **Excluded content:** none ships.
  - Curation packs are nature, castle-low-poly, beach-2, noel, construction, golf and street-furniture.
  - Grepping `dist/` (sourcemaps excluded) for `fall-guys`, `fall guys`, `fallguys`, `cardboard`, `casino` and `candy` finds nothing.
  - "gift" appears only in `icons.json` → `"quarantined": ["gift"]`. The gift PNG is not in `dist/icons/`.
- **Icon route:** the icon tool's raw-pack route serves only `.glb` from an allow-listed pack set (`tools/icons/vite.icons.config.mjs:17-21`). Nothing from the packs is executed.

## Budgets (question 2)
- **First load:** I summed gzip -9 of every file the prod page actually requested at 844×390: **702,460 B**. The report says 702,458. JS is 213,655 B (cap 450 KB); total cap is 5 MB.
- **Draco:** self-hosted. Only `/draco/draco_wasm_wrapper.js` and `/draco/draco_decoder.wasm` were fetched. No third-party host was contacted by the page.
- **Draws and triangles:** see F4.

## What I could not verify
- **Real-device behaviour:** phone frame times, iOS Safari, thermal and memory behaviour, real-finger tap accuracy, GPU cost of tint, dither and ink, and 4G time-to-playable.
- **The deployed link:** I don't have it. So I could not check the hosting headers (X-Robots-Tag, gzip or brotli) or whether the link serves the prod or the test build. The `noindex` meta is present in both `index.html` and `character.html`.
- **Pack licences:** whether any pack's licence actually permits web redistribution, recolouring, or no-attribution use.
- **Candy-pot and urns:** what `candy-pot.glb` and the medieval urns look like.
- **Other grades:** readability at dusk, at night or under season grades.
- **The tap-test claim:** "0 mis-picks". I did not re-run the tap test.

## Risks for next steps
1. **Two material paths.** Pack props use MeshStandardMaterial + regionTint, and characters use IslaMaterial ramps. ARCH §16 says IslaMaterial is "the only way a mesh gets a material". Every grade, season or time-of-day change now has to be applied twice, and the two will drift. Decide before day-night lands.
2. **Draw peaks with no safety net.** Peaks of 94 (phone) and 126 (desktop) arrive before NPCs, crops at scale, the footprint decals or the weather emitter. Build auto-drop (D-022) and a CI bench guard that checks `callsMax` early.
3. **No CI.** The gates in TESTING §1 are all manual. The first friend build will be cut by hand.
4. **Licence ledger on the critical path.** It blocks every friend round. Ask Sensei for the 7 source URLs now.
5. **Sim boundary untested.** The farming systems will be the first real test of the sim/render split. Close the lint gaps (F8) before they land.

## Possible memory items (for the main session to decide)
None about the user. All facts here come from the repo.
