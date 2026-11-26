## Advocate Final Position — Player experience for Isla (loop, day, input, HUD, 0.3 journey)

Round 3 · Session isla-phase1-20261127-0042 · Follows rulings R-01 to R-12. Authored: `/home/claude/isla/GAME_DESIGN.md`.

**Revised recommendation:** Keep Sensei's restoration circle as the spine, adding **Notice** at the start and **Remember**
between Restore and Unlock. Farming runs as the daily heartbeat beside it. Build 0.3 "First Harvest" proves one beat:
*a broken place, restored by the player's own hands about 15–20 minutes in, remembers something*. Everything rides on one
input model, "point at the thing" (auto-tool, hotbar for choices only), with phone and PC equal. Core systems stay
concept-agnostic; concept content is in WORLD.md.

**Concessions made:**
- 0.3 scope per R-08: no villager, crafting, rain, Inspect, brush-drag, night mystery event or second open project.
  The first restoration is a Repair that takes raw materials. Crafting moves to Phase 3. The villager, Rebuild, rain,
  Inspect and the night light move to 0.3.1.
- First restoration at 15–20 min (Day 2), not my original ~11 min. It now follows the overnight sprouts, which reads better.
- The illustrated memory vignette becomes a DOM Remember card: renderer still, CSS tint, about 3 lines.
- Day length is a data value starting at 10 min, not a fixed 12. Pace settings move to 0.3.1 and later.
- Camera projection goes to S1 and Sensei (R-03). Occlusion follows R-04. I own neither.
- The journey drops the map reveal, idle control icons, the workbench step and the portrait-specific layout (portrait stays playable).

**Non-negotiables:**
- No stamina in 0.3. Crops pause, never die. No fail states, no penalty at 02:00, no wall-clock gating, no hidden timers.
- Auto-tool never destroys player work. Highlight before commit on every device.
- The transformation moment (4–6 s, skippable) and the Remember card. If week 5 slips, cut anything before these.
- Clock pauses in every sheet and when the tab is hidden. Autosave on `visibilitychange`/`pagehide`; resume mid-day.
- Accessibility baseline: non-colour state cues, 48 px targets, keyboard-complete, DOM menus with ARIA, text on plates.
- Coins stay off the HUD. Restoration never costs coins.

**Implementation notes (pointers into GAME_DESIGN.md):**
- §3: day 06:00–02:00, `dayLengthRealMinutes` = 10, Day 1 at 15:00, 00:00 nudge, 02:00 no-penalty doze.
- §5: ledger stages overgrown → scaffold → restored → lived-in, in data. Repair vs Rebuild. Partial deposits kept.
- §6: soil and crop states each get a texture, silhouette or motion cue. Growth = one stage per watered night.
- §9: intent layer (Move/Target/Act/Repeat/Inspect/SelectSlot/Zoom/Menu/Back). Touch commits on release (< 10 px drift).
  The S3 fallback is a virtual stick + facing-tile action.
- §12: the timed 30-minute script, used directly as the PT1 test script.

**Asks to the Chief Architect:**
(1) Confirm the text-size and reduced-motion toggles as 0.3 Musts. Both are cheap in the DOM, and R-08 says nothing about them.
(2) Put the night light across the water first in the 0.3.1 queue.
(3) Gate stamina on specific evidence, "aimless days" **and** late bedtimes, and try shorter days before adding a second limiter.
