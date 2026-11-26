# LICENSES.md — Licence ledger (When Everything Blooms, codename Isla)

Owner: Skeptic (template and checks); evidence supplied by Sensei. Binding: rulings-v2 **V-09**, D-028, ARCHITECTURE §15/§18, TESTING §7.4.
**Status today: every row is UNVERIFIED.** Sensei states the packs are open-source (D-028). That is recorded here as a claim. The asset files carry no licence, readme or copyright metadata, so a pack becomes VERIFIED only when its source URL and licence text are recorded and checked.

## Why "open-source" is not enough on its own
Open licences differ, and a public web build triggers most of the differences:
- **Redistribution:** a web build serves every GLB and texture to anyone with DevTools. "Free for personal use" or "do not redistribute" licences are not open-source and block a public build.
- **Derivatives:** our pipeline recolours atlases and bakes geometry (ART §8). **No-derivatives (ND)** licences forbid that. **Share-alike (SA)** may bind the remastered files.
- **Attribution:** CC-BY needs credit in the form the author asks, sometimes per model, not per pack.
- **Non-commercial (NC):** fine for a free playtest, but it blocks any later paid release without re-licensing.
- Code (three.js, Draco, Preact, the candy-shop shaders) has its own notice requirements.

## Rules
1. **Dev previews** may use UNVERIFIED packs. **Public-channel builds** (`main`, `beta`; ARCH §18) ship only packs that are VERIFIED or RESTRICTED-with-limits-met. CI fails a public-channel build if a shipped pack has `licence: null`/`unknown`, an `attributionRequired` pack has no Credits text, or a pack is missing from `credits.json`.
2. Friend links stay on `beta` with `noindex` until **G5** (ROADMAP §11): this ledger complete for every shipped pack **and** the in-game Credits screen live. A link shared "only with friends" is still public once forwarded; until G5 a missing row means the pack leaves the build, not that the gate is bypassed.
3. **Excluded whatever the licence:** cardboard (whole pack, incl. the box-head characters); fall-guys (whole pack, and the name appears nowhere in code, data or `dist/`); casino money and slot machines; street vehicles, signs and barriers; noel ski, slalom, road-barrier and warning-sign props and penguins; castle weapons, siege and archery; construction power tools and container; anything with a logo. CI greps `dist/` for banned names.
4. **Festival-only with Sensei's sign-off:** casino **dice, cards, fortune wheel** (curation `approved: true` plus a DECISIONS.md entry; CI fails a casino-tagged model without it); noel gifts and baubles (recoloured, festival only). The casino row must still be VERIFIED before any signed-off prop ships.
5. **noel is a core pack** (winter region and the 0.3 held edge).
6. **Credits text is generated, not hand-edited:** `tools/licences` parses the ledger table below (keep the column names stable) into the manifest (`licence`, `sourceUrl`, `attribution`, `attributionRequired`) and `src/data/credits.json`. The Credits screen renders that file from the title screen and pause menu.
7. Any new asset, font, sound or runtime library needs a reason in `DECISIONS.md` and a row here before it is used.

## Status values
- **UNVERIFIED:** no source URL or licence text recorded.
- **PENDING:** source URL and licence text recorded; waiting for the independent check.
- **VERIFIED:** checked by someone other than the person who filled it; game use, public web redistribution and recolouring are allowed by the licence text itself (or a saved author message).
- **RESTRICTED:** allowed with limits (e.g. attribution form, NC); limits written in the row.
- **EXCLUDED:** never ships (rule 3); tracked so nobody adds it later by accident.

## Ledger: asset packs
`Slice` = used in the 0.3 hub slice per WORLD §4-§5 and §11. Licence text goes in `docs/licenses/<pack>/` (licence copy, source page capture with date).
| Pack | Use (V-09) | Slice | Source URL | Author | Licence (SPDX) | Text location | Web redistribution OK? | Recolour/derivatives OK? | Attribution required? | Credits screen text | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| nature | core | **yes** | | | | docs/licenses/nature/ | | | | | UNVERIFIED |
| castle-low-poly | core | **yes** | | | | docs/licenses/castle-low-poly/ | | | | | UNVERIFIED |
| beach-2 | core | **yes** | | | | docs/licenses/beach-2/ | | | | | UNVERIFIED |
| noel | **core** (winter) | **yes** (rime-line) | | | | docs/licenses/noel/ | | | | | UNVERIFIED |
| construction | core (hand tools, planks, ladder) | **yes** | | | | docs/licenses/construction/ | | | | | UNVERIFIED |
| golf | core set pieces (fences, arch, windmills) | **yes** (Telltale, vine fence) | | | | docs/licenses/golf/ | | | | | UNVERIFIED |
| street-furniture | core, selective | if used (ART hub list) | | | | docs/licenses/street-furniture/ | | | | | UNVERIFIED |
| medieval-dungeon | conditional (Keeping, hives) | no | | | | docs/licenses/medieval-dungeon/ | | | | | UNVERIFIED |
| candy-shop (26 GLBs) | conditional (icons only) | no | | | | docs/licenses/candy-shop/ | | | | | UNVERIFIED |
| candy-shop shaders (`*.js`, three r186) | code; only if reused | no | | | | docs/licenses/candy-shop-shaders/ | | | | | UNVERIFIED |
| casino | festival-only: dice, cards, wheel (sign-off) | no | | | | docs/licenses/casino/ | | | | | UNVERIFIED |
| cardboard | **excluded** | no | n/a | n/a | n/a | n/a | NO (rule 3) | n/a | n/a | n/a | EXCLUDED |
| fall-guys | **excluded** (name banned) | no | n/a | n/a | n/a | n/a | NO (rule 3) | n/a | n/a | n/a | EXCLUDED |
| little-elsewhere-pocket-world | reference code; only if code is reused | no | | | | docs/licenses/pocket-world/ | | | | | UNVERIFIED |

## Ledger: code, fonts, audio
Entries marked "(confirm)" are from general knowledge; confirm against the pinned version's own LICENSE file before PENDING.
| Item | Source URL | Licence (SPDX) | Shipped? | Credits screen text | Status |
|---|---|---|---|---|---|
| three.js 0.187.0 | https://github.com/mrdoob/three.js | MIT (confirm) | yes | "three.js, MIT License, (c) three.js authors" | UNVERIFIED |
| Draco decoder (self-hosted) | https://github.com/google/draco | Apache-2.0 (confirm) | yes | "Draco, Apache License 2.0, Google" | UNVERIFIED |
| Preact + @preact/signals | https://github.com/preactjs | MIT (confirm) | yes | "Preact, MIT License" | UNVERIFIED |
| idb-keyval | https://github.com/jakearchibald/idb-keyval | Apache-2.0 (confirm) | yes | "idb-keyval, Apache License 2.0" | UNVERIFIED |
| gltf-transform, sharp, Vite, Vitest, Playwright | (build/test only) | various (confirm) | no | not required; may be thanked | UNVERIFIED |
| Fonts (one row each; none chosen) | | | | | UNVERIFIED |
| Audio (one row each; none chosen) | | | | | UNVERIFIED |

## What Sensei supplies per pack (start with the six slice packs; target end of week 1, S4)
1. **Source URL** of the page the pack came from, plus a dated screenshot or PDF of it.
2. **Author** as shown on that page.
3. **Licence name and full text** (saved to the path above). If the page links a licence (e.g. CC0, CC-BY 4.0), save that page too. If individual models carry different licences, list each one.
4. Answers from the licence text: (a) use in a game? (b) public web build where files can be downloaded? (c) recolouring and modification? (d) credit required, in what words? (e) commercial use (for later)?
5. If (b) or (c) is unclear, ask the author and save the reply. **Unclear counts as not allowed.**
6. No receipts or payment details are needed for free downloads; for anything bought, an order screenshot without card details.
If a pack cannot be verified, it stays in dev previews only and a verified or procedural replacement is planned (logged in DECISIONS.md).

## How a row moves to VERIFIED
- Every column filled (or "n/a"); the licence file exists at the path and matches the row.
- Web redistribution and recolouring are "yes" in the licence text or a saved author message.
- If attribution is required, the **Credits screen text** is the exact wording the licence asks for, and Playwright sees it on the Credits screen.
- Checked by someone other than the person who filled the row; the checker's name and date go in the commit.

## Credits screen (generated from the ledger; TESTING §7.4)
Not live yet. Order: game credit line, then asset packs (alphabetical), then code libraries, fonts, audio. CC0 packs are listed with thanks even though credit is not required.
