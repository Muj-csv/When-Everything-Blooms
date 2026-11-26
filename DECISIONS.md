# DECISIONS.md

| ID | Date | Decision | Why | Decided by |
|---|---|---|---|---|
| D-001 | 2026-11-27 | Platform: web browser | Shareable link for friend playtests, phone + PC, reuses three.js knowledge and the Pocket World code | Sensei (interview) |
| D-002 | 2026-11-27 | Rendering: real 3D, fixed isometric camera | All assets are 3D .glb; keeps dynamic lighting, day–night, weather and seasons | Sensei (interview) |
| D-003 | 2026-11-27 | Single-player first; don't block co-op later | Halves scope and bug surface; friends play their own copies | Sensei (interview) |
| D-004 | 2026-11-27 | Input: PC and touch designed equally | Friends will play on phones | Sensei (interview) |
| D-005 | 2026-11-27 | Tone: cozy + gentle mystery | Story revealed through restoration | Sensei (interview) |
| D-006 | 2026-11-27 | Scope: solo, long-term, phased, early playable builds | Sensei wants his own game, improved through playtests | Sensei (interview) |
| D-007 | 2026-11-27 | Cultural identity: open, 3 concepts to be presented | Sensei asked to see options | Sensei (interview) |
| D-008 | 2026-11-27 | Asset scale rule 1u = 1 m = 1 tile; cardboard and fall-guys quarantined | Asset audit (ASSETS.md §5) | Chief Architect |
| D-009 | 2026-11-27 | Three concepts presented to Sensei; Chief Architect recommends **Pasintabi**, fallback Low Tide Post | Strongest identity and differentiation, least dependence on unknown-licence packs, cheap fog progress signal | **Awaiting Sensei** |
| D-010 | 2026-11-27 | three.js (pinned) + TypeScript strict + Vite; simulation core free of three.js, Command/Event boundary, seeded RNG | Smallest download, best phone control, owner already knows three.js; the split makes tests, saves and later co-op possible | Proposed (council R1–R2) |
| D-011 | 2026-11-27 | Camera chosen by spike S1: perspective 20° FOV vs orthographic, with screenshots sent to Sensei; a tie goes to orthographic | Artisan and Architect crossed positions in R2; it can only be settled by evidence, and it is an art-direction call | Proposed; Sensei decides after S1 |
| D-012 | 2026-11-27 | Phone budget: draw calls ≤80 target / ≤150 hard cap; ≤150k triangles; ≤5 MB first download | R2 reconciliation; 14.3 MB of duplicate textures can be removed by the pipeline (measured) | Proposed |
| D-013 | 2026-11-27 | Characters are procedural skinned chibis built in code; no AI-generated characters | Style match, licence certainty, solo-feasible | Proposed |
| D-014 | 2026-11-27 | First friend build "0.3 First Harvest" scope per rulings R-08 (no villager, no crafting, no stamina, one Repair-type restoration that ends in a Remember card) | Advocate and Strategist converged in R2; fits about 62 h | Proposed |
| D-015 | 2026-11-27 | Gate G0 (end of week 2): spikes S1 render/perf on the full 80×64 greybox, S2 character, S3 touch, S4 licence ledger | Skeptic REFINE verdict; proves the risky parts while they are cheap | Proposed |
| D-016 | 2026-11-27 | Playtest links stay private/unlisted until LICENSES.md is complete; cardboard box-head characters and the "fall-guys" name never ship | No licence files in any pack; trademark/logo risk | Chief Architect (risk control) |
| D-017 | 2026-11-27 | Culture safeguards (R-11): fictional island, community fiesta without religious mechanics, Sensei validates all Tagalog and the culture checklist | Respectful representation | Proposed; applies if Pasintabi is chosen |
| D-018 | 2026-11-27 | Terrain, water, soil and crops are generated in code in the packs' style; golf blocks are used only as props/terraces where they fit the grid | Artisan R1: golf blocks don't fit the 1 m grid | Proposed |
| D-019 | 2026-11-27 | Touch controls stay provisional at G0 and are judged at G1 (PT0, week 3) | Skeptic R3: S3 runs after G0 | Chief Architect |
| D-020 | 2026-11-27 | Plan 0.3 at week 6 but communicate a range of weeks 6–8; cut order: dither, second crop, audio, then the Remember card shrinks to an Inspect line (never the transformation moment or save versioning) | Skeptic R3 + Strategist R3: zero slack | Chief Architect |
| D-021 | 2026-11-27 | Always-on-top target ring on the selected tile, whatever the occlusion mode | Artisan R3: the silhouette fallback can hide the tile being worked | Chief Architect |
| D-022 | 2026-11-27 | Player-facing pace setting (e.g. Relaxed / Timeless) in addition to the data-driven day length; auto-drop quality tier on sustained low FPS | Scout R3: adjustable pace is the evidence-backed cozy pattern; draw calls above ~100 need a safety net | Chief Architect |
| D-023 | 2026-11-27 | If Pasintabi is chosen, 0.3 includes ONE real "tabi-tabi po" hold (spirit lights + one-line answer) on the overgrown bahay kubo; the blessing system comes later | It is the concept's "not Stardew" line and was in the Skeptic's accepted slice limits; it costs about one interaction (World Designer R3 dissent accepted) | Chief Architect |
