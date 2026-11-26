## Advocate Response to Strategist — Build 0.3 "First Harvest", day length, first session, touch spike

Round 2 · Session isla-phase1-20261127-0042 · Read: advocate.md, strategist.md (all), skeptic.md (core rec, R11, spike S3).

### (a) Strategist's position, fairly stated
- Learning speed is the value metric. A link by week 3 (0.1/0.2, PT0: perf, camera, controls) and a real friend test at week 6 (0.3, PT1, 20–30 min). Based on ~10 h/week and about 55–65 h for 0.3.
- 0.3 is thin and complete: 2 crops, plant/water/sleep/harvest/sell/buy, gathering, one dock restoration with a visible before/after, one mystery hook (ruin, note, locked door), versioned save, bug-report tool. No villagers, crafting, fishing or seasons.
- Feel is protected over content: movement, camera, touch and onboarding are Musts. If they need more time, it comes out of content. Placeholders ship first, behind manifest IDs.
- Day is about 10–12 real minutes with sleep to advance. Stamina is planned for Phase 3 ("gentle, no death").
- Fun-proof bar: 3 of 5 friends reach day 3 unprompted, median session over 15 min, no blocker in the first 10 min.

### (b) Tensions

**1. Contents of 0.3: Modify (I concede most of it).**
Reasoning: I accept his cut. No villager: the character pipeline is unproven (Skeptic S2), and a capsule villager would hurt the promise more than an absent one. No crafting system or workbench: the dock asks for raw wood and stone. One restoration, not two open at once. My one change costs almost nothing. **Merge his "mystery hook" into the dock's payoff.** When the dock is mended, a ~10 s Remember card plays: the restored dock under a sepia/vignette tint (a camera hold plus a CSS overlay, no new art) and 2–3 lines of text. The last line points at the ruin ("…she always kept the key under the old lantern"). Same content budget, but the mystery now arrives *as a reward for the player's work*, not as a sign they stumble on. The cozy-mystery identity then gets tested in PT1, not just the farming genre. The dock is a **Repair**: it completes the moment it is delivered, with a transformation, and does not advance overnight. Costs are tuned so it lands at about 15–20 min (e.g. 8 wood + 4 stone, all within sight of the dock). Day 1 at 15:00 is one config value (XS). I keep both.

**2. 12-min day, no stamina, in a thin build: Modify the length, Maintain no stamina.**
Reasoning: he is right that thin content makes a long day risky. A day with nothing to do turns 12 minutes into waiting. So day length must be a **data value, not a design constant**: ship 0.3 at **10 min** and log the hour each player goes to bed. If most players sleep before 19:00 on days 2–4, the day is too long for the content, and the fix is a shorter day or more content. Stamina is not the fix: it adds a limit to a day that already has too little in it. Days in 0.3 get their meaning from three cheap things: the overnight change (sprouts, a wake card that names it), the sleep card's "Tomorrow:" line, and the 15:00 start, which makes day 1 a 6-minute taste. I disagree with stamina in Phase 3. I propose it be gated on PT1/PT2 evidence ("days feel aimless" in feedback **and** a late bedtime), not planned in advance. Decide at G2.

**3. First-30-min journey by week 6: Modify (a reduced version is achievable).**
Cut or swap (each is a follow-up, not a blocker): villager → none; workbench/plank step → dock takes raw materials; brush drag-to-plant → tap plus hold-to-repeat (already my fallback, E.5); illustrated memory → tinted camera hold plus text; full Journal → a single sleep card (Today / Tomorrow); map reveal and second project → the Remember card points at the ruin; portrait polish → portrait playable but landscape tuned; idle hint icons → footprints only.
Keep, because the emotional payoff depends on them: the 15:00 arrival at the broken dock; glowing footprints to the house; the chest reveal; **auto-tool "tap the thing"** in place of a tool hotbar; dock repair → Remember; the sleep card; sprouts on the morning of day 2.
Auto-tool against his tool hotbar: Maintain. It is *less* UI, not more: a target→verb lookup table (tree→chop, dry soil→water) plus a hotbar for seeds only. It is the same thing as the Skeptic's "context action on the facing tile". The rule that the hoe never touches a planted tile prevents the mis-till failure in R11. Net cost against his plan: about +1 S (footprints, Remember card), paid for by dropping the tool-switch UI and 3 of his 5 hint cards.

**4. Touch-controls spike: Modify. It goes inside the walking skeleton (week 2), and PT0 (week 3) is the test.**
Reasoning: S3 does not need farming. It needs tap-to-move, tile highlight-before-commit, and one dummy act (tap a tile → it darkens, "till"). Build that into 0.2 and run the Skeptic's scripted task (walk, act on 4 tiles, act on one prop) at PT0 on friends' own phones, **portrait and landscape**, iPhone included. Pass bar as the Skeptic set it: ≤1 wrong-tile action per tester and no requests for help. **G1 at week 3 must gate touch as well as fps.** If touch fails, the week 4–5 interaction work is built on the fallback (joystick + facing-tile action) rather than reworked after PT1. Because S1 (perf) shares the same scene, both can run in one PT0 session.

### (c) Proposed contents of build 0.3 "First Harvest"

**Must-have**
1. Day 1 starts at 15:00, arriving by rowboat at the broken dock; a 2-line letter card (skippable).
2. Glowing footprints dock → house; brambles at the door teach "tap the thing" (+fibre).
3. Chest in the house: tools are granted silently; the seed pouch appears on a seeds-only hotbar.
4. Auto-tool context action (tap / click / E) with highlight-before-commit; hold to repeat.
5. 2 crops (fast 1–2 days, slow 3–4 days); unwatered crops pause and never die; soil state readable without colour.
6. Gathering: trees and rocks near the dock; "+N Wood" pills.
7. Dock **Repair** board (icons + fill, partial deposits kept) → transformation → **Remember card** that points at the ruin (the mystery hook, with a locked door).
8. Sell box + seed stall. Coins appear only in the shop or bag, never on the HUD.
9. Sleep any time; a soft nudge at 00:00 and a no-penalty doze at 02:00; sleep card with "Today / Tomorrow"; wake card that names the overnight change.
10. Autosave on sleep **and** on `visibilitychange`/`pagehide`; resume mid-day; leaf icon (no modal).
11. Clock pauses in menus, cards and hidden tabs. Day length is a data value (start at 10 min).
12. Plain-language error cards: no WebGL, slow load, storage blocked.
13. Touch targets ≥44 px; landscape tuned, portrait playable; keyboard-only path works end to end.

**Nice-to-have (cut in this order if late)**
1. Light blinking across the water at 20:00 + one Inspect line (S, high mystery value; I would fight to keep it).
2. Inspect (long-press / right-click) on 5–8 objects with one-line observations.
3. Rain (waters crops).
4. Drag-to-brush planting and watering.
5. Low-fps "Light graphics?" prompt.
6. Portrait-specific layout (closer camera, 4-slot hotbar).

**The one emotional beat 0.3 must contain:** *the dock you arrived on, broken, is mended by your own hands about 15–20 minutes in, and it remembers someone.* Repair → transformation → Remember → a pointer to the locked ruin. If PT1 friends leave without seeing that beat, we tested a farming prototype, not Isla. Add one PT1 check: "Did you see the dock memory? What do you think happened here?"
