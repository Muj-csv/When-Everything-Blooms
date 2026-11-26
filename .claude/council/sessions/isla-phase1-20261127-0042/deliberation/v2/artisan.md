## Artisan v2 note — ART_DIRECTION.md rewritten (269 lines)

**Decisions**
- Identity: handcrafted keepsake diorama. Signature idea **held light**: each held region is frozen at its own hour of light, with suspended particles and 15% wind. Only the hub's sun moves. Release = **the Exhale**, a 4 s wave from the landmark; the 0.3 Repair bloom reuses the same code.
- One RGBA world mask per area (1 texel/tile; held-edge weights, jar strength, bloom) plus `uRegion[3]` season uniforms. One "cover" path serves snow, leaf litter, petals and frost. Jars = a mask write plus one range in the shared particle pool: 0 new draws.
- Ambient bucket is 4 draws: particle pool, one premultiplied card mesh (halos, god-rays, fog curtains, light pools), shader-only creatures, smoke. Per-region budgets are 41–71 draws at Mid. Held regions render a static shadow map once (0 shadow draws per frame).
- Camera: perspective, vertical FOV 22° (portrait capped at 26°), pitch 40° (S1 compares 36/40/44), yaw 45°. Player framed 55% down the screen. D-021 ring always on top. S1 gates per ARCHITECTURE (200 taps / 0 mis-picks, dither ≤0.5 ms, occlusion CPU ≤0.2 ms, 10-min soak).
- Fixed review items 7, 8, 11 (0.187.0), 12 (5 s tier window, auto-drop, DPR 1.5 phone / 2.0 desktop High) and 15 (1 m steps). All Pasintabi/Filipino tokens and dressing removed. New magic token `glow.wonder`.
- Assets per V-09: noel core; casino dice/cards/wheel plus noel gifts/baubles festival-only with Sensei sign-off; cardboard and fall-guys excluded; ski/slalom/road signs/penguins excluded.

**Pushback / needs from others**
- **Architect:** the ARCHITECTURE S1 table still says "p95 ≤16.7 ms mid phone" (V-10: ≤33 ms) and "4 pairs ortho/persp × 35/40". V-08 decided perspective, so S1 should compare pitches and build ortho only on failure.
- **Architect:** please add to S1 (a) actors with blob shadows plus a static or ≤4 Hz shadow map vs per-frame, and (b) `IslaMaterial` at full permutation, not a placeholder (fill rate is the real phone risk).
- **World Designer:** held hours (§2) are a visual proposal; adopt or override. Observatory and sanctuary need a held state. Pick the 0.3 held edge (winter or autumn recommended; both are cheap). Keep 1 m level changes off the main farm (a step is nearly chibi height).
- **Advocate:** the Moonbean condition rule drives one uniform; the visuals are ready for either outcome.
- **Sensei / honest risk:** distinct identity for 7 regions solo comes from light + palette + one prop family + one particle per region, not new kits. Pack reuse may show. Held light may read as a bug unless the suspended particles sell it, so test it in 0.3.
- Portrait perspective roughly halves top-edge tile height. I support GAME_DESIGN's landscape-tuned recommendation.
