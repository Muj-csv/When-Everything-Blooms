# TASKS.md — Phase 1: Discovery & Planning

Backend: sequential subagents (agent teams and workflows are not enabled in this environment). Each agent writes only its own file under `.claude/council/sessions/<session>/deliberation/`.

| Studio role | Agent (model) | Phase 1 assignment | Status |
|---|---|---|---|
| Chief Architect | Claude Opus (main) | Asset audit, interview, delegation, synthesis, final docs | in progress |
| Asset Specialist | Chief Architect | ASSETS.md | done |
| Research Agent | Scout (sonnet) | Design study of Stardew Valley, Fields of Mistria and peers: loops, pacing, what to borrow and avoid | R1 ✓ R2 ✓ R3 running |
| World Designer + Creative Writer | general-purpose (opus) | 3 original concepts (different cultural identities), island layout, mystery spine | R1 ✓ R2 ✓ R3 running |
| Game Designer + UI/UX | Advocate (opus) | Core loop, day structure, player journey, dual PC/touch input | R1 ✓ R2 ✓ R3 running |
| Graphics Engineer / Art Director | Artisan (opus) | Art direction, palette/lighting unification, camera, asset gap strategy | R1 ✓ R2 ✓ R3 running |
| Technical Architect / Gameplay Eng | Architect (opus) | Stack, systems architecture, save/load, data model, performance | R1 ✓ R2 ✓ R3 running |
| Project Manager | Strategist (sonnet) | MVP cut line, phased roadmap with testable milestones | R1 ✓ R2 ✓ R3 running |
| QA / Risk | Skeptic (opus) | Failure modes, scope risks, test strategy, concept validation | R1 ✓ R2 ✓ R3 running |

## Round 3 document ownership (one writer per file)
| File | Owner |
|---|---|
| ARCHITECTURE.md | Architect |
| GAME_DESIGN.md | Advocate |
| docs/design/WORLD.md | World Designer |
| docs/design/ART_DIRECTION.md | Artisan |
| ROADMAP.md | Strategist |
| TESTING.md, LICENSES.md | Skeptic |
| docs/research/REFERENCE_GAMES.md | Scout |
| DECISIONS.md, TASKS.md, CHANGELOG.md, CLAUDE.md, ASSETS.md | Chief Architect |

## Owner inputs needed (blocking)
- Choose a concept (D-009).
- Licence sources for the 12 packs (S4 / LICENSES.md).
- Pick the camera after S1 screenshots (D-011).
