# Round 2: Skeptic responds to World Designer
Session: isla-phase1-20261127-0042 · Inputs: CLAUDE.md, round1/skeptic.md, round1/world-designer.md. This file rates risk only. Choosing the concept is the owner's call.

## Skeptic Response to World Designer

**(a) Their position, summarised**
- Three original concepts. Recommended: **1 "Pasintabi"**, a hidden Filipino barrio island where you ask the spirits' permission and bring people home. Fallback: **2 "Keeper of Small Weathers"**, which fits the current assets best. Third option: **3 "Low Tide Post"**.
- Pasintabi's identity rests on a verb the player performs: hold to say "tabi-tabi po". It only ever rewards and never punishes. Progress shows as a fog ring that thins after each restoration, which is cheap to render and easy to read on a phone.
- Most of the world reuses existing packs, re-read through the culture. The admitted gap is 3–4 hero models (bahay kubo, bangka, parol, balete) plus about 6 secondary ones (bamboo, kalabaw, banderitas, local crops, sari-sari front, food props).
- Layout: an 80×64-tile island with about 3,300 m² walkable, 9 areas, one continuous scene plus a grotto interior, and a 7-step unlock chain. Everyday trips take 15 s or less. Phase 2 starts with Farm, Plaza and Daungan.
- They named their own risks: representation, religion, asset load, crowd animation, glossary balance.

**(b) Tensions**

**T1 Scope. Maintain on the slice, Modify on the test scene.** As a long-term map, 80×64 is modest: about 2× my 40×40 slice area, 19 s to cross, and no fast travel needed. As a Phase 2 build target it fails REFINE condition 1. The unlock chain also hides scope the area count doesn't show:
- From step 3 on, gates need befriended villagers. That means a relationship system, which is on my DO-NOT-BUILD list.
- Steps 6–7 rely on "low water" and the "lowest tide of Amihan". That quietly brings in a tide system, which is Concept 3's core engine feature.
- The grotto is a second scene with its own transitions.
- Festivals and bayanihan need crowds of animated characters.

*Mitigation:* unless the owner deliberately chooses a tide, swap the tide gates for one-way scripted reveals (for example, the sandbar appears permanently once the bantayan is lit). The World Designer's own build order (areas [1]+[2]+[3] first) is close to my slice, and I accept it with the limits in (c).

**T2 Per-concept risk.** See the table in (c).
- *Licences:* none of the three concepts uses the fall-guys or cardboard-character content, so R9 shrinks for all of them. The unknown licences (R8) apply to every concept. What differs is how concentrated each concept is on particular packs.
- *Differentiation as a risk reducer:* Pasintabi is the only concept a tester is unlikely to sum up as "Stardew but 3D" in the first 10 minutes. That materially lowers R14 (clone perception) and R2 (motivation). Its costs, cultural representation and hero assets, each have a clear owner and mitigation.

**T3 REFINE conditions, status after reading the concepts**
| # | Condition | Status | Evidence / what is still missing |
|---|---|---|---|
| 1 | Scope Boundary + DO-NOT-BUILD | Partial | Day-1 build order proposed. The 9 areas, tide, festivals and bayanihan gates are still unbounded until (c) is adopted. |
| 2 | S1 mobile performance | Not met, risk lowered | Fog is a single parameter, height is capped at 8 m, vegetation is instanced. Still unmeasured on an iPhone. |
| 3 | S2 character pipeline | Not met | Crowd scenes are deferred to Phase 4–5 with a rig-less fallback. That fits my order. |
| 4 | S3 touch controls | Not met, scope added | The pasintabi hold is a new gesture. On iOS a long-press triggers the callout menu or text selection. Needs `-webkit-touch-callout:none`, `user-select:none`, a hold of about 400–500 ms with a progress ring, and cancel on drag. Add it to the S3 script. |
| 5 | Licence ledger | Not met, R9 partly addressed | No concept needs the banned packs. Ledger entries are still required for every pack the slice uses. |
| 6 | "Why not Stardew" sentence | **Met as options** | Each concept has a one-line hook. The owner picks one and approves it. Pasintabi puts the mystery on Day 1 (letter, page, fog), which meets "mystery in the slice". |
| 7 | Save contract | Not met, scope added | v1 schema and fixtures must cover per-structure restoration stage, fog progress, letters and pages read, and spared or blessed tiles. |

**T4 My adjustment. Modify: build small, test big.** Spike S1 should load the **full 80×64 greybox** (instanced props at the planned density, plus the fog ring and one shadow map), not a 40×40 test scene. The design assumes one continuous scene, so a pass on a smaller scene would validate the wrong thing. Gameplay is still built only inside the slice footprint.

**(c) Concept risk table** (H/M/L, judged at first-slice and Phase 2 scale)
| Risk | 1 Pasintabi | 2 Small Weathers | 3 Low Tide Post |
|---|---|---|---|
| Scope | **M–H.** 9 areas, an implied tide, grotto scene, crowds. The slice hook is cheap (fog + hold). | **H.** The hook needs at least 2 biomes, per-zone VFX and a jar system even in the slice. | **M.** The tide is a core engine system from day one (moving water, walkability that changes with time). Letters are cheap text. |
| Asset gap | **H.** Bahay kubo is central to the identity and no pack has an equivalent. 7 local crops, kalabaw, bamboo. | **L–M.** Bells, jar, VFX: mostly engineering, not art. | **L–M.** Lighthouse, post props, bottle. |
| Licence dependency | **M–H.** Spread over about 9 packs, so more ledgers to complete, but losing one pack means a swap, not a collapse. | **H.** Concentrated on noel. One bad licence removes a quarter of the island. | **M–H.** Concentrated on beach-2. |
| Cultural representation | **H, mitigable.** A living culture, folk spirits and religion-adjacent beats (fiesta, Undas). The World Designer's guardrails are sound. | **L.** Invented culture. | **L.** Neutral coastal setting. |
| Differentiation vs Stardew / Coral Island | **H.** Strongest of the three, which lowers motivation and audience risk. | **M.** The weather jar is fresh; the frozen-seasons premise is familiar. | **M.** The tide clock and letters are distinct, but farming becomes secondary, which puts the farming-game promise at risk. |
| Phone performance (World Designer's rating; I agree) | L | H | L–M |

**Accepted first-slice limits** (written for Pasintabi; equivalents for the other concepts at the end)
- **Areas:** Farm [1] with only the 12×8 starting plot; Plaza [2] with the well and one storefront; Daungan [3] with one dock and the arrival point. Walkable footprint at most about 48×36 tiles. The rest of the island stays fog-hidden behind colliders.
- **New bespoke models: at most 1** (bahay kubo), plus the player character from S2. Two-day time-box. Fallback: a re-dressed beach-2 cabin, logged in DECISIONS.md. The bangka uses the rowboat as a stand-in. Balete, parol, bamboo, kalabaw and banderitas are deferred.
- **Crops:** 3 from the local list, procedural (R5).
- **Restoration:** 1 (the plaza well), with 4 visible states.
- **Mystery:** 1 letter from Lola, 1 fiesta-book page, 1 fog step. Fog is a global scene parameter, with no volumetrics.
- **Pasintabi:** 1 mound, moved to the farm edge from [4], with 1 outcome (move a tile over, get richer soil). No spirit-friend roster.
- **NPCs:** no animated villagers. A returning resident is shown by a change in the world (the store lit, laundry hung out), not by a character. No relationship values and no dialogue system. Letters use a plain text panel.
- **Excluded from the slice:** tide, grotto interior, seasons, festivals, bayanihan gates, islet, terraces, and a glossary system (use inline meanings on 6 or fewer terms instead).
- **Equivalents if the owner picks Concept 2:** the farm strip, 1 pocket and 1 bell-tower restoration, 1 jar type, 1 VFX. **If Concept 3:** the post office, 1 path that a two-state tide floods (no continuous tide simulation), 3 letters.

**Non-negotiables before the slice grows:** FIRST PROOF passes on a phone and a laptop; S1–S3 pass; every pack used in the slice has a ledger entry. If Concept 1 is chosen, add a term-and-depiction list (each Filipino term, its meaning, who checked it) that the owner approves before any shared link, with no religious mechanics and no hostile spirits.
