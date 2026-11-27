# Advocate v4 note: GAME_DESIGN.md integration of rulings-v4 (340 → 365 lines)

- §4: D5 confirmed with the ceiling (tint + 3–5 prop swaps per released-region season); anchored = named fallback; "pending" removed; D11 Option C scope note (Part One ends on clue 9).
- §5/§6 (D7): frost beds = 2 tiles; jar never removed, floor = tint-only. Maths: 4 seeds, 2 bed tiles; frost on either of the first two nights gives ripe in 2. No jar → 2 ripe D4, 2 ripe D5. One stilling on D2 or D3 → all 4 ripe D4 (the end-of-build harvest). So the jar matters, and skipping it costs a day, never a bean.
- Moonbean is now Must in effect (jar needs it); only its polish is cut (§15 D7 cut order written out).
- O1 held pocket (§5 + §12 clock pill "—:—", SR label "Time is held here"): no prompt, wind 15 %, hanging flakes, muffled steps; sim time runs; no farming, no let-go inside; free exit; not a save area change.
- O6 (§11): `LetGo` intent; hold ~0.8 s ring (`letGoHoldMs`); tap only highlights; Repeat = farm tiles only; a selected jar = aiming (tap moves preview, never uncorks); PC hold click / E / Space; Hold/Toggle setting ships in 0.3; long-press Inspect never on let-go targets.
- O3 (§10): vane = `telltale.pointsAt`, never HUD; turns only on events; Journal → Island line + Almanac entry.
- O4 (§10): 21 milestone types (13 can fire in 0.3); logging Must (save schema 1 `almanac[]`), page Should; final card quotes first harvest, first let-go, latest Moment.
- O5 (§12): Bottle this view; shelf max 12, never auto-replaces; Share only if Web Share files exists; local only.
- O2 (§14): D2 footprints are plain frost, never glowing, so they don't read as the D1 guide prints.
- §14 re-timed (D2 06:40 → 07:20 footprint detour, jar beat 30 s with the pocket); every row checks at 30 s per game hour. §16: 4 answered questions removed; Almanac voice and hold length added.
- Needs: Architect (`LetGo` intent, `almanac[]`, `telltale.pointsAt`, pocket volume flag for the clock); World Designer (pocket gap + bounds, 2 frost-bed tiles, Telltale sequence, final-card frame).
