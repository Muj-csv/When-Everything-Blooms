# Architect v2 note: ARCHITECTURE.md for "When Everything Blooms"

Changes
1. Concept: Pasintabi/Keeper/Low Tide references removed; core stays concept-agnostic, region ids are data keys (V-07).
2. Seasons (V-02, new §10): `calendar.released[]` + per-region `{heldSeason, released}`; release is a consequence of restoration (`releases` in data), emitted as the `seasonReleased` Event, not a Command. New season joins when the current one ends. Fixed DailyTick order, sorted-id iteration. Render uses an R8 region-map texture + `uSeason[8]` table (no per-instance attribute needed).
3. Jars (V-03, new §12): jar = item with `meta{weatherType,charge,source}`; `useJar` Command; per-area effect list + derived `fx` tag mask (≤5×5, expires in DailyTick); `weatherEffectStarted/Ended` Events; fx texture + ≤1 pooled emitter in the ambient bucket; farming queries `soilTags` (Moonbean frost works with authored frost patches OR a jar); `since` check enforces one new jar type per build.
4. Inhabitants (§20): interface sketch only (pure `placeAt`, friendship, dialogue), Phase 4, ≤8 actors.
5. Camera (§7): perspective default; ortho is an S1 fallback switch, not a player option. Desktop-High post is a lazy `render/post` chunk; mobile Playwright asserts it is never requested.
6. Deployment (§15, §18): public link, Credits screen, ledger-driven `licence`/`attribution` per pack, CI fails public builds without a recorded licence; casino dice/cards/wheel need `approved` flag; cardboard/fall-guys banned.
7. V-10 numbers applied (5 MB, 10 s, 33/40/16.7 ms, DPR, 5 s window, auto-drop, 16 h, save triggers, `__isla` dev/test, 1 m heights, three 0.187). Owner personal details removed.
8. ADRs 014-017 added; S1 plan now: perspective, full 80×64, held-edge tint test, jar emitter cost test.

Pushback / flags
- V-02: new season enters at the end of the current one (avoids mid-season state breakage); WORLD must say which regions have `heldSeason = null`.
- Seasonal looks are grading in 0.3, not extra atlases (size budget); winter props come from noel models.
- The 5 s auto-drop thresholds and `three/addons` post size are UNVERIFIED until S1.
