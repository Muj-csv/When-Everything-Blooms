# LICENSES.md — Licence ledger (Isla)

Owner: Skeptic (template); evidence supplied by Sensei. Status today: **every row is UNVERIFIED**. The asset files carry no licence, readme or copyright metadata, so rights cannot be inferred from them.

## Rules (R-09, R-10)
1. **Playtest links stay private/unlisted (with `noindex`) until every pack used in the build is VERIFIED** and S4 is complete (R-09). A web build serves the GLB files to anyone who opens DevTools, so "redistribution in web build" is the column that matters most.
2. **Assets without a verified licence do not ship in public builds** (R-10). An UNVERIFIED pack may be used in private prototypes only, and it must be swappable.
3. **Never ship:** the three cardboard box-head characters, anything using the "fall-guys" name, and the quarantined groups: cardboard, fall-guys, casino money/slots, street vehicles/signs, construction power tools/container, castle weapons/siege.
4. CI fails if a banned name or a quarantined path appears in `dist/`. No pack is added to the manifest until its row says VERIFIED or the build is private.
5. Any new asset or dependency needs a reason in `DECISIONS.md` and a row here.

## Status values
- **UNVERIFIED:** no evidence yet.
- **PENDING:** evidence supplied, being checked.
- **VERIFIED:** licence text saved in the repo, proof of purchase or source recorded, redistribution in a web build explicitly allowed.
- **RESTRICTED:** allowed with limits (e.g. attribution, no source redistribution); limits written in Notes.
- **REJECTED / QUARANTINED:** must not ship; stays out of the manifest.

## Ledger
Licence text goes in `docs/licenses/<pack>/` (copy of the licence, receipt, page capture). Paths below are the planned locations.

| Pack | Source URL | Author | Licence name | Licence text location | Proof of purchase | Redistribution in web build allowed? | Attribution required? | Status |
|---|---|---|---|---|---|---|---|---|
| beach-2 | | | | docs/licenses/beach-2/ | | | | UNVERIFIED |
| candy-shop (26 GLBs) | | | | docs/licenses/candy-shop/ | | | | UNVERIFIED |
| candy-shop shaders (`*.js`, three r186) | | | | docs/licenses/candy-shop-shaders/ | | | | UNVERIFIED |
| cardboard (quarantined, never ships) | | | | docs/licenses/cardboard/ | | NO (R-10) | | UNVERIFIED |
| casino (quarantined, never ships) | | | | docs/licenses/casino/ | | NO (R-10) | | UNVERIFIED |
| castle-low-poly | | | | docs/licenses/castle-low-poly/ | | | | UNVERIFIED |
| construction | | | | docs/licenses/construction/ | | | | UNVERIFIED |
| fall-guys (quarantined, never ships) | | | | docs/licenses/fall-guys/ | | NO (R-10) | | UNVERIFIED |
| golf | | | | docs/licenses/golf/ | | | | UNVERIFIED |
| medieval-dungeon | | | | docs/licenses/medieval-dungeon/ | | | | UNVERIFIED |
| nature | | | | docs/licenses/nature/ | | | | UNVERIFIED |
| noel | | | | docs/licenses/noel/ | | | | UNVERIFIED |
| street-furniture | | | | docs/licenses/street-furniture/ | | | | UNVERIFIED |
| little-elsewhere-pocket-world (reference project code; only if code is reused) | | | | docs/licenses/pocket-world/ | | | | UNVERIFIED |
| three.js (pinned version) | https://github.com/mrdoob/three.js | three.js authors | MIT (confirm) | docs/licenses/three/ | n/a | | Keep the copyright and licence notice | UNVERIFIED |
| Draco decoder (self-hosted) | https://github.com/google/draco | Google | Apache-2.0 (confirm) | docs/licenses/draco/ | n/a | | Keep the notice | UNVERIFIED |
| gltf-transform (build tool only; not shipped) | https://github.com/donmccurdy/glTF-Transform | Don McCurdy | MIT (confirm) | docs/licenses/gltf-transform/ | n/a | n/a (build tool) | n/a | UNVERIFIED |
| Fonts (one row per font; none chosen yet) | | | | docs/licenses/fonts/ | | | | UNVERIFIED |
| Audio, if any is added later | | | | docs/licenses/audio/ | | | | UNVERIFIED |
| Preact or other runtime libraries, if used | | | | docs/licenses/libs/ | | | | UNVERIFIED |

The pack count is 12 model packs: beach-2, candy-shop, cardboard, casino, castle-low-poly, construction, fall-guys, golf, medieval-dungeon, nature, noel, street-furniture. The quarantined rows are tracked so that nobody adds them later by accident. Entries marked "(confirm)" in the open-source rows are from general knowledge; confirm against the pinned version's own LICENSE file before marking VERIFIED.

## What Sensei needs to supply for each pack
Please gather these for the packs the first build uses first (the nature, beach-2, castle-low-poly, noel and golf packs are the likely candidates; the world designer's pack list decides). For each pack:
1. **Source URL** of the page you got it from (store page, marketplace listing or download page).
2. **Author or seller name** as shown on that page.
3. **Licence name and the licence text.** Save the full text or a PDF/screenshot of the licence page, with the date you captured it. If the page only says "standard licence", save the marketplace's licence terms as they were on the day of purchase.
4. **Proof of purchase or free download:** receipt, order email, or account download history. Screenshot with the order ID is enough; do not send card numbers or payment details.
5. **The three questions answered from the licence text:** (a) May the files be used inside a game or app? (b) May the files be distributed inside a public web build, where users can download them? (c) Is credit required, and in what form?
6. If the licence does not clearly answer (b), write to the seller and save their answer. Unclear counts as NOT allowed.

If a pack cannot be verified, say so. The plan then is to leave it out of the public build and use a verified or procedural replacement (logged in `DECISIONS.md`).

## How a row moves to VERIFIED (checked by someone other than the person who filled it)
- All columns filled, no blank cells except "n/a".
- The licence file exists at the stated path and its text matches what the row says.
- Redistribution in a web build is "yes" in the licence text itself, or in a saved seller message.
- If attribution is required, the credit line is added to the in-game credits screen and to this file before shipping.

## Credits (to be completed from the ledger)
None yet.
