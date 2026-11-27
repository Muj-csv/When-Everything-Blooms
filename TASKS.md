# TASKS.md — "When Everything Blooms" (codename Isla)

Backend: sequential subagents (agent teams and workflows are not enabled here). One writer per file per round.

## Phase 1: Discovery & Planning — status: COMPLETE (decisions made 2026-11-27)
| Studio role | Agent (model) | Owns | Status |
|---|---|---|---|
| Chief Architect, Asset Specialist | Claude Opus (main) | ASSETS.md, DECISIONS.md, TASKS.md, CHANGELOG.md, CLAUDE.md, rulings v1–v3, GDD doc | done |
| Research | Scout (Sonnet) | docs/research/REFERENCE_GAMES.md (Parts 1–2) | done |
| World Designer, Writer | general (Opus) | docs/design/WORLD.md | done (v2) |
| Game Designer, UI/UX | Advocate (Opus) | GAME_DESIGN.md | done (v2) |
| Art Director, Graphics | Artisan (Opus) | docs/design/ART_DIRECTION.md | done (v2) |
| Technical Architect | Architect (Opus → Sonnet) | ARCHITECTURE.md | done (v2) |
| Project Manager | Strategist (Sonnet) | ROADMAP.md (Options A/B/C) | done (v2) |
| QA, Risk | Skeptic (Opus) | TESTING.md, LICENSES.md, v2 review | done (v2) |
| Independent reviewer | Craftsman (Sonnet) | read-only cross-doc review (R3) | done |
| Integration | general (Sonnet) | applies rulings-v3 fixes across docs | done (see integration-log.md) |

## Owner inputs needed (see the GDD "Decisions needed from you")
- Week 1: licence sources for nature, castle-low-poly, beach-2, noel, construction, golf (S4).
- Week 2: character look (S2), camera angle (S1 screenshots 20/25/30°), playtester list incl. an iPhone.
- Before week 4: season model ceiling (D-029), tone (Tamsin, Wyn), jar vs frost beds, opportunities O1–O6, cast size, finale in view.
- Week 6–8 (G2): scope Option A/B/C; name/brand.

## Phase 2 (starts after the week-1 inputs): spikes S1–S4 → G0
| Task | Owner | Exit check |
|---|---|---|
| Repo scaffold, deploy (unlisted `beta` channel, noindex) | Architect | live private link with build stamp |
| S1 render/perf on full 80×64 greybox, perspective, held edge, jar emitter | Architect + Artisan | ARCHITECTURE §22 pass table |
| S2 character kit + expression set | Artisan | Sensei picks look |
| S3 touch controls (≥5 testers at PT0) | Advocate | ≤1 wrong-tile action per tester |
| S4 licence ledger | Skeptic + Sensei | first-slice packs VERIFIED |
