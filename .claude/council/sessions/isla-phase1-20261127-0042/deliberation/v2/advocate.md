# Advocate v2 note: GAME_DESIGN.md rewrite for When Everything Blooms

**Decisions (in GAME_DESIGN.md)**
- Design tests T0–T5 come from Sensei's philosophy line. Every system must pass T0 (Respect) plus its own line, or it is cut.
- V-02 written as rules: early-spring 7-day loop; landmark Rebuild releases a season; release 1 completes spring, 2–4 add seasons; out-of-season crops go dormant, never die; jars change conditions, never the season; released regions keep a fill spot.
- 0.3 jar = **Frost-light**, one effect (frost-touched 3×3 until dawn). Safe in the D-020 cut order (cut before Moonbean). Needs the 0.3 visible edge to be `winter`; otherwise cut, not redesigned.
- Jar rules: max 3 jars ever, never bought; one fill per jar per day (fill spot dims, brightens at dawn); footprint preview before uncork; one weather per tile, newer replaces older; no combos in v1; ≤1 draw per effect.
- Moonbean: no water; +1 stage per open-sky night, +2 on frost-touched soil; 3 nights (2 with frost). Turnip: 2 watered nights, 3 meshes. Moonbean uses 4 of ART's 5 kit stages.
- Friendship: five-petal bloom, no numbers, no decay, no negative gifts; gifts can't fill the last two petals; Moments are invitations that wait; shops use an honesty box.
- Festivals: the first time is a milestone that starts when you arrive (cannot be missed); after that, yearly and optional.
- Fixes: Repair instant, scaffold only for Rebuild; restoration inputs are never sold in shops; FPS tier drops automatically, no prompt; V-10 save triggers; clock maths in §14 checked (30 s per hour; Day 1 at 15:00 gives ~5 real min).

**Pushback**
1. V-02 says it spreads the content load. That holds early, but fully cycling regions need 24 looks late in the game. A season must be a material/prop **layer**. "Anchored regions" is offered as the fallback.
2. Release order should follow the calendar, so winter comes last and needs frost-loving magical crops.
3. Theme: "letting the moment end" can make restoring feel like loss. Frame each release as the moment kept safe (memory + fill spot).
4. Solo scope: 6 regions × 4–6 full arcs × festivals × 7 jars is multi-year. Propose 1.0 = hub + four season regions, with observatory and sanctuary as the closing chapters.
5. Needs from others: ARCH `CropDef.advanceWhen/bonusWhen` and `frost-touched`/`covered` tile tags; WORLD places the frost rim, fill spot and jar at the `winter` edge, gives the Repair no scaffold and sells no restoration inputs; ART references §6 stage counts.
