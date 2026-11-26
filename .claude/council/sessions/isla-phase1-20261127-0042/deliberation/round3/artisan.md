## Artisan Final Position — Isla Art Direction (Round 3)

**Revised recommendation:** Keep the "sun-faded keepsake diorama" identity, with colour as the restoration signal. It is built from one remastered atlas set plus one `IslaMaterial` (no post-processing on phones). Camera is decided by the S1 blind screenshot test, with Sensei's pick final and a tie going to ortho (R-03). Full spec is in `docs/design/ART_DIRECTION.md`.

**Concessions made:**
- Perspective is no longer my default. It is a candidate. Both projections ship behind one rig. A tie goes to ortho (R-03), which I accept.
- Phone budget is the Chief's: <=80 draw calls target, 150 hard cap including the shadow pass, <=150k tris. My ambient layer is cut from 10 to <=6 draws.
- Dither fade ships in 0.3 only if S1 passes the frame-time gate. Otherwise silhouette only (R-04). The target ring is drawn always-on-top as a fallback.
- Corrected my own numbers: embedded images 18.3 MB, but only 52 unique images (4.0 MB), so 14.3 MB (56%) is duplication. I withdraw "saves ~18 MB" and the cardboard 6.4 MB figure.
- Remaster is data only (`content/atlas-remaster.ts`). The Architect owns the pipeline code. I write `IslaMaterial`; the Architect reviews it.
- Actors capped at 8 on screen (R-07). I had proposed 6 on phones, so I defer to the ruling and treat 6 as the Low tier.
- Cardboard box-head characters and any "fall-guys" naming are excluded (R-10). The remaining cardboard and fall-guys packs stay quarantined. Event props are renamed in the manifest.

**Non-negotiables:**
- Contrast and non-colour cues: dual-tone interaction ring (>=3.75:1 on all 8 tested grounds), shape-based ripeness, wet-soil sheen plus furrow geometry.
- One material path: no mesh gets a material except through `createIslaMaterial`. No pure #000 or #fff in the world.
- No AI-generated characters. The CC0 rigged base is a fallback only after its licence is verified.
- Reduced-motion fallback for every ambient effect and for the bloom. Functional fades are kept.
- Cultural dressing only with R-11 safeguards, and only if Sensei picks Pasintabi.

**Implementation notes:**
- Tokens (hex, 60-30-10) and the time-of-day table are in ART_DIRECTION.md sections 6 and 7. The grading table lives in `data/lighting.ts` (plain numbers, three.js-free).
- Shader budget: Isla, water, sky and silhouette/rim, <=4 programs. Permutations are pre-compiled with `compileAsync` behind the loading screen.
- S1 must show Sensei 4 blind screenshot pairs (ortho/persp x 35/40 deg pitch), plus the tap-accuracy and frame-time results.
- Golf-blocks disagreement is kept (stated, not blocking): terrain is generated in code in the golf blocks' style. Golf fences and arch are still used.
