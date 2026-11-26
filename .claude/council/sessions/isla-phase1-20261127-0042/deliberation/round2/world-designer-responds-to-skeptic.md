# Round 2 Challenge: World Designer + Creative Writer responds to Skeptic
Session: isla-phase1-20261127-0042 · 2026-11-27 · Read: my Round 1, skeptic.md, strategist.md (core recommendation). I do not pick the concept; that is Sensei's call.

## (a) The Skeptic's position, fairly stated
- REFINE, not GO. Prove the risky parts first: one ~40×40 vertical slice, plus spikes for iPhone Safari performance (S1), the character pipeline (S2) and touch controls (S3), before any production code.
- Scope × solo capacity is the top risk (R1/R2 Critical). A written DO-NOT-BUILD list is required, and it currently includes villagers, relationships, a dialogue system, interiors and festivals.
- None of the 12 packs has a known licence, and a web build serves raw GLBs. A licence ledger must be green before any public link; cardboard and fall-guys content must stay out.
- "Feels like a Stardew clone" (R14) is a real risk. The game needs a one-sentence hook, and the mystery has to show up in the slice: one ruin, one clue, one restored structure.

## (b) Tensions
| # | Tension | Stance | Reasoning |
|---|---|---|---|
| 1 | Pasintabi scope | **Modify** | The Skeptic is right: 9 areas and 4 hero models can't be a first slice at ~10 h/week with a friend build around week 6. I keep the 80×64 master map as the design target but build only a 40×40 window of it. The slice gets one new model and no villagers who talk. |
| 2 | Cultural representation | **Maintain + strengthen** | I keep my Round 1 guardrails (fictional lowland island, spirits as neighbours, no Cordillera borrowing, no religious mechanics). I add an owner sign-off checklist, because an AI writer will produce stilted Tagalog and miss things only a lived-in reading catches. |
| 3 | "Why this isn't Stardew" | **Maintain** (written below) | Each concept already has a signature verb. The hook names that verb. |
| 4 | Asset licensing | **Modify** | Under licence risk my fallback order changes. Concept 2 depends most on unknown packs and has the worst first slice, so **Concept 3 overtakes Concept 2 as the fallback.** |

On whether the Skeptic's points make another concept the better *first slice*: Concept 2 is clearly the worst, because its identity only reads with ≥2 weather pockets on screen, which means per-zone VFX on a phone that S1 hasn't cleared yet. Concept 3 roughly ties Concept 1 on slice cost: a tide plane moves vertically, letters are just text, and it adds zero new hero models. Its weaknesses are that farming is secondary and that it rests on a single pack (beach-2). Concept 1 still carries the most distinct identity, but only if its one new model (the bahay kubo) lands. Sensei should weigh that dependency.

## (c) Concrete resolutions

### 1. Smallest Pasintabi slice ("0.3 First Harvest", within the Skeptic's MUST-HAVE list)
- **Area:** a ~40×40 window over the farm corner of the master map, placed now so the slice becomes the final farm and nothing gets rebuilt later. It contains [1] Lola's farm (starting plot 12×8), a forest-edge strip of [4] with Ka Nuno's mound (moved 6–8 tiles south to sit inside the window), and a dock stub of [3] as the arrival point. The plaza, terraces, cliffs, cove, grotto and islet are not built; the fog hides the zone edge.
- **New models: 1.** The bahay kubo, in three states (overgrown / scaffold / restored). The overgrown and scaffold states come from nature plant-ruins plus construction props, so it is one mesh. Fallback if it isn't ready within a ≤2-day time-box or Sensei rejects it: beach-2 `cabin-01` (already on stilts) with a thatch-coloured roof material. **Stand-ins:** balete = `tree-06` scaled up; bangka = `rowboat`; Lola's baul = a simple box. **Deferred:** parol, kalabaw, bamboo, banderitas.
- **Villager: none interactive.** Ka Nuno appears only as spirit lights plus a single one-line toast during pasintabi, with no dialogue system. Lola appears only as a letter on the table, as a static text card. Mang Teroy is just the boat that dropped you off.
- **Mystery beat (the Skeptic's "1 ruin, 1 clue, 1 restoration"):** letter ("open the house before the rains") → hold to say *tabi-tabi po* at the mound → lights; sparing the spot gives a seed → grow 3 procedural local crops (suggested: kamote, pechay, talong; Sensei to confirm) → sell and buy planks → restore the bahay kubo → page 1 of the fiesta book appears in the baul and the fog steps out one notch.
- **Pasintabi-specific DO-NOT-BUILD (slice):** a spirit roster beyond Ka Nuno-as-lights; the diwata or grotto; festivals or perya; bayanihan; a tide system; a glossary system (use 3–4 inline translations instead); colour-grade progression (only the one-step fog parameter).
- **Later unlock order (each step waits on the previous phase's playtest):**
  1. **Phase 3:** full [3] Daungan; Mang Teroy as the first villager (first dialogue); fishing; bangka model.
  2. **Phase 4:** [2] Plaza with the well and sari-sari; Aling Bining plus her ledger (starts the relationship system); full [4] Forest with the hero balete.
  3. **Phase 5:** [5] Terraces and [8] Cove; seasons as systems; first fiesta (Pista ng Ani) with a rig-less crowd.
  4. **Phase 6+:** [6] Bantayan, [7] Grotto interior, [9] Islet and parol; finale; kalabaw; bayanihan carries.

### 2. Cultural representation: how to avoid "costume"
- **Everyday, not spectacle.** Culture shows up in verbs and routines (asking permission, the sari-sari credit ledger, *merienda*, letters), not as scattered icons. A banned-icon list keeps out jeepney-as-decoration, "tribal" patterns and mixed-region symbols.
- **Spirits keep their own logic.** Ka Nuno is courteous and has his own wants; he isn't a quest dispenser or a monster. Softening the folk belief (offending a nuno traditionally brings illness; we make it mischief) is a choice Sensei makes knowingly.
- **Diaspora with dignity.** OFW and emigration are shown as necessity and love, never as tragedy porn or as guilt for having left.
- **Sensei personally validates:** (1) all in-game Tagalog and Taglish (he rewrites; I draft meaning only); (2) how *tabi-tabi po* and *nuno sa punso* are depicted; (3) the diwata's role; (4) Lola's voice and her letters; (5) food, crops and fiesta details against what he knows; (6) patron-saint fiesta vs harvest fiesta; (7) which one or two regional touches come from his own experience; (8) the glossary translations.
- **Second reader:** add one focus question to each friend round: "Did anything feel fake or touristy?" His testers are likely Filipino, which makes them the right readers. One more test for every new item: would a lola from a real barrio recognise this, or only a tourist?

### 3. One-sentence hooks ("why this isn't Stardew")
- **Pasintabi:** You don't inherit a farm to optimise; you return to a Filipino barrio its own spirits hid in fog, and every change you make starts by asking permission: *tabi-tabi po*.
- **Keeper of Small Weathers:** Your farm sits where four frozen seasons meet, so instead of waiting for the calendar you carry weather across the island in jars until the year learns to turn again.
- **Low Tide Post:** The tide, not the clock, decides where you can walk each day, and your friendships are forty-year-late letters you finally deliver.

### 4. Licence dependency (none of the three uses cardboard or fall-guys)
| Concept | Dependence on unknown-licence packs | Why |
|---|---|---|
| 2 Small Weathers | **Highest** | Its identity *is* the noel winter set plus the nature autumn trees. Those are distinctive and hard to replace from CC0 sources, and it needs few new models to dilute that dependence. |
| 3 Low Tide Post | **Medium, concentrated** | Leans on beach-2 almost alone, a single point of failure. The rest (tide shader, letters) is engineering and text with no licence risk. |
| 1 Pasintabi | **Lowest for identity, widest in breadth** | It touches the most packs (~10). But its identity-bearing pieces (bahay kubo, balete, parol, bangka) are new, so their licence is known if they are made in Blender or come from CC0 sources. If a generation tool is used, R7 applies: read its terms first. Its generic props (palms, rocks, houses) are the easiest to swap. The slice uses only nature, beach-2, construction and the new bahay kubo. |
**Action for every concept:** the slice's pack list goes first in the licence ledger, so Sensei needs receipts for only 3–4 packs to clear the first friend link.
