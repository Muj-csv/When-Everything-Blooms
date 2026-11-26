## Architect Final Position — Isla technical architecture (Round 3: Converge)

**Revised recommendation:**
- Stack: three.js (exact pin **0.187.0**, latest on npm 2026-10-30; fall back to 0.186.0 if IslaMaterial fails to compile) + TypeScript 6.0 strict + Vite 8.
- A three.js-free sim core: Commands in, Events out, seeded RNG, fixed 60 Hz step.
- 1 m grid with 16×16 render chunks; in-house collision and A*; DOM/Preact UI.
- One camera rig with both projections. S1 gives Sensei the evidence to choose.
- The full spec is in `/home/claude/isla/ARCHITECTURE.md`. All ADRs are Proposed.

**Concessions made:**
- **Camera:** dropped "ortho by default". Perspective 20° / pitch 40° / yaw 45° is now the default candidate, with ortho behind the same rig. My picking and shadow-fit arguments for ortho were convenience, not need. A tie goes to ortho (R-03).
- **Occlusion:** the dither-fade is no longer "later". It is built in S1 and ships in 0.3 if it passes the frame-time gate (R-04). Artisan's readability case (hidden target tiles) is correct.
- **Compression:** the default output codec is **Draco, with the decoder self-hosted** (R-09). Meshopt is only measured in S1.
- **Pipeline ownership:** I own the code. Artisan owns `atlas-remaster.ts` and `IslaMaterial`. Images are deduplicated by content hash, not by pack (Chief's 52 unique images / 4.0 MB measurement).
- **Characters:** one ActorView instead of two kinds. Action timing lives in `data/actions.ts` (Artisan's contract). The cap is 8 animated actors (R-07).
- **Leaner layout:** dropped my separate `state/` folder (GameState types moved into `core/`). Kept `audio/` minimal.
- **Tooling pins:** TypeScript is pinned to 6.0.3, not 7.x. typescript-eslint 8.74 declares `typescript <6.1.0`.

**Non-negotiables:**
1. The sim never imports three.js or the DOM and never reads `Math.random` or `Date`, enforced by lint. Without this we lose tests, replayable bug reports, context-loss recovery and the co-op path.
2. Saves are a diff on the authored world, with a schema version, migrations plus fixtures, 3 rolling backups and export/import **from the first friend build**. Sensei edits the island every build, and lost farms end playtests.
3. Stable string ids everywhere (items, assets, authored uids). Never array indices.
4. **One material factory and one pipeline.** No mesh gets a material any other way, and models are never scaled in scene code.
5. No build goes to friends without `?bench` numbers from a real low-end phone against the R-05 budget.

**Implementation notes:**
- Raw packs never enter the repo, because CI cannot reach `/home/claude/assets/`. The pipeline runs locally and commits its ~1–2 MB curated output; CI checks it against the manifest hashes.
- The manifest records each pack's licence status. A `public` build fails on `unknown`, and `content:validate` also blocks R-10 quarantined assets and banned names in `dist/`.
- Picking intersects the ray with the `y = h` planes, so it is projection-independent. Occluder candidates come from a fixed tile stencil (~20 lookups), not raycasts.
- Remember card: the clock pauses, one tinted frame is drawn, the render loop stops, and the DOM card shows. It costs no GPU while open.
- UNVERIFIED and checked in S1/S4:
  - per-instance fade on `BatchedMesh`
  - Safari's `storage.persist` behaviour
  - whether Vercel Hobby can password-protect production (fallback: Cloudflare Access)
  - whether the pinned dependency set installs cleanly together
- **Concern, raised but followed:** S1 on the full 80×64 greybox inside weeks 1–2 is tight at ~10 h/week. I scoped it as "pipeline-lite" with a ~16 h timebox and an explicit cut order.
