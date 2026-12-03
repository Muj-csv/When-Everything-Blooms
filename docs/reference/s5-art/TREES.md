# Trees in the top-down view (S5, Artisan, 2026-12-03)

**Question.** Which nature-pack trees and pines read best in the Stardew-style top-down oblique camera (D-041), and which should replace the olive blocky ones? The castle pack has no trees, so it is not covered here. This is a recommendation only: `content/maps` and `content/assets/curation.json` belong to the Architect/World Designer and were not edited.

**Evidence.**
- `s5-trees-sheet.png`: 17 tree models plus the stump.
- `s5-pines-sheet.png`: 14 pines.
- Each model is the RAW pack `.glb`, served read-only through the lab's allow-listed `/packs/` route. Each is drawn in the game's top-down rig (k = 1, zoom index 2 at 1600 px), under the 13:00 hub key, on the `grass` token, with its ground footprint outlined.
- Labels: `file (game id) · height`.
- Capture: `python3 -I docs/reference/s5-art/capture_s5.py s5-trees-sheet.png s5-pines-sheet.png`.
- Sizes and triangle counts are in `s5-stats.json`.

**What makes a tree read from above (D-041).**
- A tree draws `k × height` tiles up the screen, so the canopy silhouette is the whole read. The trunk barely shows.
- Good reads have:
  - one clear outline (a capsule, or a stack of tiers);
  - a value step from the pale hub grass, which renders around `#c3d4a0`;
  - a hue away from the ground's yellow-green.
- The olive models fail on hue and value. They sit in the same yellow-green family as the grass, a little darker, so they read as murky, sickly patches. The blocky cube-cluster canopies also look rough at the far zoom.

Contrast against the sheet's flat `#8eba5b` grass. The in-game hub grass is paler, so every ratio is a little higher in play.

| File (id) | Canopy | vs grass | Height / footprint | Tris | Top-down read |
|---|---|---|---|---|---|
| tree-01 (`tree-cypress-a`) | deep green `#2b6326` | **2.89** | 4.5 m / 1.3 | 396 | **Best.** A clean capsule and a dark, cool green. |
| tree-02 (not curated) | teal green `#47835f` | 1.80 | 4.3 m / 1.3 | 388 | Good. Same capsule; its blue-green hue separates it from the grass. |
| tree-03 (`tree-cypress-b`) | olive `#6c6f29` | 2.14 | 3.5 m / 1.3 | 396 | **Poor.** Olive and muddy, the same hue family as the ground. |
| tree-04 (`tree-round-b`) | teal blocky `#41835d` | 1.82 | 3.5 m / 2.7 | 1,760 | OK. Busy cube canopy, but the hue holds. |
| tree-05 (`tree-round-a`) | olive blocky `#76752d` | 1.94 | 4.1 m / 3.0 | 1,088 | **Poorest.** Olive and blocky, it reads as a dead bush. |
| tree-06 (not curated) | deep green blocky `#2f6b2a` | 2.59 | 5.5 m / 3.8 | 2,048 | Good shade-tree read, but large: 1 per screen. |
| tree-07/08/09 (`tree-amber-a/b/c`) | amber | 1.6–1.8 (hue carries it) | 3.1–3.7 m | 276–762 | Good for Rustlewood. tree-08 is the cleanest outline. |
| tree-10 (`tree-bare-a`) | bare | — | 5.0 m | 828 | OK as the winter swap. |
| tree-11 / tree-12 | bare, thin | — | 4.6 / 5.8 m | 294 / 1,045 | Poor: they read as sticks. |
| tree-13 | twisted bare | — | 6.3 m | 1,440 | A strong one-off silhouette. Keep for a hero/held-edge prop, not dressing. |
| pack-tree-03 | cypress grove (green/olive/teal) | — | 4.5 m / 4.6 × 2.6 | 1,972 | A good "copse" read in one instance. It contains one olive trunk. |
| pack-tree-01 / -02 / -04 | pine cluster / huge mixed clump / amber trio | — | 4.7–5.5 m | 2.9k / 6.7k / 1.1k | -01 is busy; -02 is too big and too many tris; -04 is fine for autumn. |
| pine-08 | bright green tiers | — | 3.3 m / 1.2 | 1,552 | **Best pine.** The tiers give texture from above. |
| pine-07 / pine-13 | teal tiered cone | — | 3.0 / 2.7 m | 1,920 / 2,208 | Very good, and dense. |
| pine-09 | round green tiers | — | 2.4 m / 1.7 | 1,552 | Very good as a small round "bush-tree". |
| pine-06 (`pine-short`) | green, small | — | 2.9 m / 1.0 | 527 | OK and cheap. |
| pine-01/02/03 (`pine-slim` = 03) / pine-04 | thin feathery / olive | — | 3.0–4.7 m | 403–574 | Poor: thin sticks; pine-02/04 are olive. |
| pine-10/11/12 (`pine-snowcap` = 10) | snow | — | 3.0–3.6 m | 1.4k–3.1k | Winter only. pine-11 reads best. |

## Recommended swaps (by model id; for the Architect / World Designer to apply in `content/`)

1. **`tree-cypress-b` → nature `tree-02`.** Same family, same 1×1 footprint, about the same tris (388 vs 396). Teal instead of olive.
   - Simplest form: re-point `tree-cypress-b`'s `file` in `curation.json` from `tree-03.glb` to `tree-02.glb`.
   - Or curate `tree-02` as `tree-cypress-c` and drop `tree-cypress-b` from `HUB_TREES` and the meadow band.
2. **`tree-round-a` (tree-05) → nature `tree-06`** for the one or two hand-placed shade trees, such as the `tree-round-a` at (25, 31) by the farm.
   - In `HUB_TREES` scatter, drop `tree-round-a` and give its weight to `tree-cypress-a`.
   - tree-06 is 3.8 m wide and 5.5 m tall (it covers about 5 tiles of screen), so keep it out of `KEEP_CLEAR_TALL` rows and at most one per screen.
   - Cheaper alternative for scatter: nature `pine-09` (2.4 m round tiers, 1,552 tris). It reads as a round bushy tree, not a conifer.
3. **`pine-slim` (pine-03) → nature `pine-08`** for the heights. Same 1×1 footprint; +1.1k tris per instance.
   - If the heights' triangle budget objects, use `pine-07` for some of them or lower the band's density.
   - Keep `pine-short` (pine-06).
4. **Optional:** curate `pack-tree-03` (cypress grove) as one "copse" instance at the forest edge. It replaces 3–4 scattered cypresses with one draw-friendly instance.
5. **Keep:** `tree-cypress-a`, `tree-round-b`, `tree-amber-*`, `tree-bare-a`, `pine-short`, `pine-snowcap`, `snow-pine-*`.
   - The amber trees read on hue, which is the point of Rustlewood.

**Cost note.** Swaps 1 and 2 (scatter) are triangle-neutral or a saving. Swap 3 adds about 1.1k tris per heights pine; there are about 10 on screen at most (≈ +11k, inside the 150k cap). tree-06 doubles tree-05's tris, so it is for hand placement only.

**Not changed by this:** the atlas remaster (ART_DIRECTION §8), which would tint the nature atlas toward the hub palette. Until it lands, the swaps are the cheap fix for the olive reads.
