# CLAUDE.md — Project Rules: "When Everything Blooms" (codename Isla)

Owner & creative director: Sensei. Chief Architect: Claude (Opus). Every agent reads this file first.

## What we are building
A cozy farming & life-sim RPG on an island, in **real 3D with a Stardew-style top-down camera** (grid-aligned oblique orthographic view, D-041), running **in the web browser**. **Single-player first** (architecture must not block co-op later). Controls designed for **PC and phone equally**. Tone: **cozy + gentle mystery**, an original mystical fantasy world (D-024). Concept: Keeper of Small Weathers; regions held in single seasons, weather jars, the year grows back (D-029, pending). Solo long-term project, shipped as a playable link early and improved through friend playtests.
Inspirations: Stardew Valley, Fields of Mistria. These are references, never templates: no copied names, characters, art, UI layouts or text.

## Sources of truth
| File | Holds |
|---|---|
| `GAME_DESIGN.md` | vision, mechanics, loops, progression |
| `ARCHITECTURE.md` | engine/stack, systems, data flow, save format |
| `ASSETS.md` | asset inventory, gaps, integration rules |
| `ROADMAP.md` | phases and milestones |
| `TASKS.md` | who is doing what |
| `DECISIONS.md` | every significant decision and why |
| `CHANGELOG.md` | completed changes |
| `TESTING.md` | test cases, known issues, quality bar |
Raw assets live in `/home/claude/assets/` (read-only). Briefs live in `docs/brief/`.

## Working rules
- Owner's final creative direction: `docs/brief/03-final-creative-direction.md`. Latest binding rulings: `.claude/council/sessions/isla-phase1-20261127-0042/rulings-v2.md`.
- No personal details about the owner in project docs beyond name and role.
- Phase 2 (Playable Foundation) is underway: builds 0.2+ are live on Vercel; see ROADMAP.md.
- Prefer the supplied assets. Any new asset or dependency needs a reason in `DECISIONS.md`.
- Creative identity, story, core mechanics, art direction, platform and major architecture changes go to Sensei with options and a recommendation. Routine engineering calls are made and logged.
- One agent per file at a time. Agents write only to files they are assigned in `TASKS.md`.
- Nothing is "done" without evidence: Implementation → Independent review → Testing → Integration → Approval.
- Never report work, tests or agent activity that did not happen.

## Conventions (to apply from Phase 2)
TypeScript strict, ES modules, Vite. `src/` organised by system (`core/`, `world/`, `systems/`, `ui/`, `data/`). Game data in typed JSON or TS tables, not hard-coded in logic. 1 world unit = 1 m = 1 tile.

## Commits (owner rule, 2026-11-28)
- Commit with the repo's configured git identity (Ian Flores). Never add Co-Authored-By, Claude-Session or any AI-attribution line to commit messages.
- Agents commit locally only; the Chief Architect verifies and pushes to GitHub (`main` deploys to Vercel production; other branches get preview URLs).
