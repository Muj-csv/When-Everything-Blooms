## Strategist Response to Advocate (Skeptic spikes folded in)

**Their position (fair summary):**
- The first session must show the game's identity: restoration plus a "Remember" memory beat, delivered inside ~20-25 min, or a phone-in-bed friend never returns.
- Day 1 starts at 15:00, days are 12 min, no stamina, no crop death. Evening, sleep and morning sprouts fit one ~13 min sitting.
- One input model ("point at the thing"): tap-to-move with pathfinding, auto-tool, hotbar holds choices only, DOM overlay UI.
- v1 cut: sector-1 restoration (3-4 projects), 4-5 crops, minimal crafting (workbench, ~8 recipes), rain, 1 villager, Inspect crumbs.
- Brush-drag is a Should; coins stay off the HUD; accessibility baseline is not optional.

**Overall:** I agree on the *what* and disagree only on the *when*. Their list is a good v1 for the whole of sector 1, not for the first build.

### Tension 1: contents of 0.3 (week 6) -- MODIFY
Adopt: 15:00 start, 12-min days, no stamina (also deletes my Phase 3 stamina item, about 6h saved), auto-tool, tap-to-move, a Repair-type first restoration, and the Remember beat. Hold the line on: crafting, the villager, 4-5 crops, brush-drag, rain.
- First restoration inside 20-25 min is a content-tuning rule, not engineering. Cost: ~0. Use their Old Well (next to the farm, shorter walk). The Dock becomes the first overnight Rebuild in 0.3.1.
- Crafting (workbench, recipes, sheet: ~8h) is the single biggest add. For 0.3, the well takes raw wood, fibre and stone. The gather -> deliver -> transform loop still shows identity. Crafting lands at the start of Phase 3. Their journey step 12 is dropped, so the first restoration lands at ~9-10 min, not 11.
- One villager is valuable but needs dialogue UI plus a character variant. It goes to 0.3.1, the first thing friends see after PT1 feedback.

### Tension 2: can the emotional payoff be cheap? -- MAINTAIN my cut, ADOPT their beat in cheap form
Yes for the memory beat, mostly yes for the villager. Neither needs a cutscene.
- **Remember beat (~4h):** DOM overlay card. One still image captured from our own renderer (restored well, golden light, CSS sepia/vignette), 3 lines of text, Skip after 1s, one Journal entry. No animation, no voice. It replaces my "ruin + locked door" hook, so the net add is ~1h.
- **Villager (~5h, 0.3.1):** static NPC (recoloured procedural character, idle bob), no schedule, no pathing, 4-6 lines on the same dialogue box the Remember card already built. Appears after the well. No gifts or friendship.
- **Do not cheap out on:** the transformation moment (dust, settle, shimmer, 4-6s, skippable). It is the delight peak. Spend art time here, not on the villager.
- **Morning card + day-end Journal page (~2h):** this is the "return tomorrow" hook, so it stays in 0.3 as a text-only sleep sheet.

### Tension 3: Skeptic spikes in the week-3 skeleton -- MODIFY (adopt all four, time-boxed, overlapped)
The skeleton is the spike vehicle, so net cost is ~8h, not ~16h.

| Spike | When | Box | Pass criteria / what it changes |
|---|---|---|---|
| iPhone Safari perf + survival | Wk 1 (deploy by day 3) | 6h | Terrain + ~200 instanced props + self-hosted Draco on a real iPhone and mid Android: 25+ fps, <15s load, survives tab background; check `webglcontextlost` and storage eviction. Fail = cut scene budget before features (G1). |
| Character pipeline | Wk 1-2 | 2 days (~6h overlap) | Procedural vs CC0 rigged vs AI-gen, judged by Sensei on screenshots. Default is procedural; the villager only starts after this passes. |
| Touch controls | Wk 3 (PT0) | 3h inside build | Tap-to-move+A* vs optional stick on 3 friends' real thumbs, portrait and landscape. If A* misfires, ship the stick as default. |
| Licence ledger | Wk 1, owner task | 2h, no code | `LICENSES.md` per pack. **Gate:** link stays private (<=5 trusted friends) until the ledger exists. Fall-guys and cardboard are excluded from the bundle from day 1. |

New gate **G0, end wk 2:** perf and character spikes resolved. Otherwise week 3 becomes spike-only.

### Tension 4: effort re-check
Original 0.3: ~60h (and I admitted zero slack). Delta:
- Adds: Remember card +4, tap-to-move/A* +3 net of joystick, day/morning card +2, spikes +8, dialogue box shared (counted above) = **+17h**
- Cuts: 2nd crop -3, ruin hook -3, grid inventory to seed pouch + list -3, 2 tool poses not 4 -2, bug-report-lite (build stamp + pre-filled form link, serverless later) -4 = **-15h**
- 0.3 net: **~62h = 6.2 weeks**. Week 6 holds with no slack, so I call it "6, range 6-7". Contingency rule: if wk 5 ends behind, the Remember card shrinks to an Inspect line, never the transformation.
- 0.3.1 (+~20h, 2 wks): villager 5, dock rebuild with overnight stage 6, crop 2 3, rain 3, full bug report 4.

### Revised 0.3 "First Harvest" contents (end wk 6)
**Must:** terrain, character, tap-to-move + WASD, iso cam (3 zoom steps, no rotate), auto-tool, DOM overlay UI, 1 crop (4 stages), till/plant/water/harvest, gathering, day clock 15:00 start / 12 min, sleep + morning card + journal page, sell crate + seed stall, Old Well Repair with transformation + Remember card, footprint/idle hints (no tutorial), versioned save + autosave on `visibilitychange`, build stamp + report link, smoke test, text-size and reduced-motion toggles (cheap in DOM).
**Should:** SFX (6-8) and one loop (silent is OK), dither-fade occlusion (else level-design sightlines), settings sheet.
**Won't (0.3):** crafting, villager, crop 2+, rain, brush-drag, dock rebuild, stamina (never in v1), fishing, decor, seasons, animals.

### Revised weeks
- Wk 1: repo, deploy, build stamp, iPhone spike, character spike, licence ledger. Wk 2-3: terrain, character, A*/WASD, camera. **PT0 + G1 end wk 3.**
- Wk 4: auto-tool, inventory, crop, gathering. Wk 5: day clock, sleep, shop/crate, save v1, well board. Wk 6: Remember card, hints, polish, smoke. **0.3 + PT1 end wk 6.**
- Wk 7-8: 0.3.1 (villager, dock rebuild, crop 2, rain). Phase 3 now wk 9-13 (5 wks: stamina deleted, crafting added).
- 1.0 candidate moves from ~wk 28 to ~wk 30 (+2), plus the old 25% contingency.

**Self-check on my blind spots:** I am adding enabling work (spikes, A*, save-on-hide), not cutting it. The cuts are all content breadth, not feel.
