# Round 1 Position: World Designer + Creative Writer

Session: isla-phase1-20261127-0042 · Date: 2026-11-27
Inputs read: CLAUDE.md, session.md, 01-game-brief.md, concept-loop-sketch.png, ASSETS.md, contact sheets (nature, beach-2, castle-low-poly, noel, golf, medieval-dungeon), pocket-world `World.ts` (for tone).

## Core recommendation

Give Sensei the three concepts in Appendix A, and recommend **Concept 1, "Pasintabi"**. It is a Filipino barrio island that was hidden, not abandoned. You return to it, ask its old spirits' permission before changing anything, and bring people home one restoration at a time. It keeps his "Forgotten Island Reborn" loop but adds a reason the island was forgotten, a payoff for restoring it, and a culture behind it.

## Key argument

Of the three, Pasintabi has the most distinct identity and the clearest emotional pull, and it fits what Sensei has long wanted to make: narrative Filipino games with cultural and emotional depth. Few cozy farming games show a Filipino barrio from the inside, and Sensei can be its cultural authority himself. Its signature mechanic, *pasintabi* (asking permission before you clear or dig), turns the restoration loop from "use the land" into "come to terms with the land". That gives the "gentle mystery" tone a verb the player actually performs. The existing packs fit better than you might expect:
- castle-low-poly houses (stone base, timber, tile roof) read as **bahay na bato**
- castle watchtowers and walls read as Spanish-era **bantayan** and **kuta** ruins
- golf blocks become small hillside **terraces**
- beach-2 stilt cabins and shops become a fisherfolk **daungan** and **talipapa** market
- casino dice and wheel become the fiesta **perya** (fair)
- noel string lights and gifts carry **Pasko** (Christmas)

Progression can show up as a fog bank around the island that thins with each restoration. It is cheap to render, readable on a phone, and *is* the story: the forgotten island becomes findable again. The honest cost is a short list of must-make assets (bahay kubo, bangka, parol, balete tree) on top of the gaps every concept shares (characters, crops, terrain). If those prove too expensive, **Concept 2, "Keeper of Small Weathers"**, has the best fit with the current assets and is the fallback.

## Risks if ignored

- **Generic cozy-island syndrome.** A neutral "inherit a farm, fix the town" premise competes head-on with Stardew/Mistria and loses. The brief asks for something "memorable rather than another conventional farming simulator". Without a culture and a mystery verb, restoration is just a checklist.
- **Off-style or off-culture asset drift.** If the identity isn't fixed before layout, the island ends up as "whatever packs we have" (European castle town + Christmas village + tropical beach), with no internal logic. Whichever concept wins, it should decide what each pack *means* in the world.
- **Cultural flattening.** If the Filipino direction is chosen without the guardrails below (living culture, not costume; folklore as neighbours, not monsters; regional specificity), it risks reading as a souvenir-shop Philippines. That would be worse than not doing it.

## Dependencies on other agents' domains

| Agent | What I need |
|---|---|
| **Game Designer** | Fit the restoration gates (Appendix B) to the core loop and economy. Decide how much pasintabi actually gates (my proposal: soft rewards, no punishment). Set season length and calendar. |
| **Asset Specialist** | Feasibility and cost of the concept-specific gaps (bahay kubo, bangka, parol, balete, kalabaw). Recolour feasibility (noel ice to capiz/pearl). Casino ×8–10 rescale. Construction pack for "restoration in progress" stages. |
| **Graphics Engineer** | Fog-ring + colour-grading progression. Per-area season tint. Camera view size on phone. Whether the 80×64-tile island runs as one continuous scene (I assume yes, with culling) and the grotto as a separate interior scene. |
| **Gameplay Engineer** | Hold-to-interact "pasintabi" action and the per-object spirit-presence flag. Data-driven restoration stages (overgrown → scaffold → restored → lit). |
| **UI/UX Designer** | Touch-friendly hold gesture for pasintabi. A light in-game glossary for Filipino terms (tap a word to see its meaning). The letters UI. |
| **Creative Writer** (my other hat) / **Research Agent** | A folklore and regional-reference pass. Sensei is the final cultural authority. |
| **Project Manager** | The bayanihan "house carry" and fiesta crowd scenes need character animation. Schedule them late (Phase 4–5) with a rig-less fallback. |

---

## Appendix A: Three original concepts

### Concept 1: PASINTABI *(The Island That Waited)*: recommended

**Hook:** Return to your Lola's emptied island barrio. Ask the old spirits' permission before you change anything, and bring the people home one fiesta at a time.

**Premise.** You are a city-raised grandchild (Manila; name and gender chosen by the player) who has never seen Lola's home island. Lola Ines, alive but too frail to travel, asks you to "open the house before the rains". The island doesn't appear on the ferry company's route anymore. Only old Mang Teroy's bangka still makes the crossing, through a fog that never seems to lift.

**Mystery spine.**
- *What is hidden:* Thirty years ago a typhoon year emptied the barrio. Families left for the city and abroad. The island's spirits (an elder of the mound, a diwata of the shore grotto) had always had a quiet agreement with the barrio: the people asked permission and kept the fiesta, and the island sheltered them. With no one left to keep the agreement, the spirits did the only kind thing they knew: they **hid the island in fog** so it wouldn't be taken or spoiled while it waited. That is why it was "forgotten".
- *How restoration reveals it:* Lola's fiesta book (*libro ng pista*), the record of every fiesta and who cooked, sang and carried what, has its pages scattered. Each restored landmark (well, plaza stage, terraces, bantayan) returns a page and thins the fog. The pages show, slowly, that Lola was the last person who kept the agreement, and that she left believing she had failed the island.
- *Resolution:* You light the old bantayan and enter the capiz grotto, where the diwata keeps the island's memory. The diwata doesn't need you to "fix" anything. It asks you to hold the fiesta again. The fog lifts, the ferry returns, and Lola comes home for the first fiesta in thirty years. You become the one who asks permission now.

**Emotional core.** Homecoming and *utang na loob* (a debt of gratitude) to place and family. The diaspora ache: a barrio emptied by necessity, not neglect. Leaving was not a betrayal; coming back is not a duty. It's a choice the island welcomes.

**Signature mechanic: Pasintabi.** Before cutting an old tree, clearing a mound, digging a new plot or opening a ruin, the player can *hold* interact to say **"tabi-tabi po"** (excuse me, please make way). Small lights then show what lives there.
- Sometimes it is fine to proceed.
- Sometimes a spirit asks you to leave that spot or move a tile over. Honouring the request gives a blessing: fireflies, richer soil around it, a rare seed, a new spirit friend.
- Skipping pasintabi is never punished harshly (at most a mischievous small inconvenience). The game rewards courtesy rather than punishing rudeness.

A second, late-game pillar is **bayanihan restorations**. Big projects (moving a bahay kubo, raising the entablado stage) need villagers you've befriended to show up, so relationships become the building material.

**Uses existing packs:**
- *nature:* `tree-06`/`pack-tree-02` as stand-ins for the balete, `plant-ruin-01..03` and `bramble` for overgrown houses, `rock-*`, `tree-trunk`, `wood-log-*`, flowers for offerings and gardens.
- *beach-2:* `palm-tree-01..13`, `cabin-01..03` (houses on stilts at the daungan), `shop-01/02` (talipapa stalls), `dock-01..04`, `rowboat` (stand-in until a bangka exists), `boat-01` (the returning ferry), `fishing-rod-*`, `fishing-float-*`, `coral-*`, `seaweed-*`, `life-guard-chair` (a *bantay-dagat* sea-watch lookout), `table-01/02` (handaan feast tables).
- *castle-low-poly:* `large/small-red-house` and `-blue-house` (bahay na bato in the población), `watchtower`, `castle-tower-02` (the bantayan), `wall-01..05` partly sunk and overgrown (kuta ruins), `fountain` (plaza well), `lantern-01/02`, `medium/small-brazier` (bantayan fire), `flag-01/02` recoloured (banderitas), `windmill` (sugar or rice mill on the terraces).
- *golf:* `modular-kit-*` grass blocks (hillside terraces, cliff steps, raised garden beds), `obstacle-07/08` vine fences, `obstacle-12` flowery arch (fiesta arch).
- *medieval-dungeon:* `door-frame-01`, `column-*`, `urn-*` (banga/clay jars), `chest-01` (animated lid; Lola's baul), `torch-01`, `mural-lamp` (grotto and the bantayan's storeroom).
- *noel:* `string-light-01/02` (fiesta and Pasko lights), `gift-*` (pamasko), `christmas-ball-*` (Pasko décor), `ice-pillar-*`/`ice-arch-*` **recoloured to pearly capiz** for the grotto.
- *casino* (rescaled): dice and `fortune-wheel` (the perya color game and wheel).
- *candy-shop:* sweets stall (stand-in for kakanin and fiesta treats).
- *construction:* axe, shovel, hammer, wheelbarrow, planks/bricks as restoration stages.
- *street-furniture:* benches and lamps for the plaza.

**Key asset gaps this concept adds** (beyond shared gaps: characters, crops, terrain, animals):
1. Bahay kubo (nipa hut), the farmhouse and barrio homes. This is critical to the identity.
2. Bangka (outrigger boat).
3. Parol (star lantern). Simple, could be procedural.
4. Balete tree with hanging roots (a hero landmark).
5. Bamboo (poles, fences, the bayanihan carry).
6. Kalabaw (carabao).
7. Banderitas (strung flags; could be procedural).
8. Local crops: palay, kamote, kalamansi, mango, sitaw, talong, malunggay.
9. Sari-sari store front.
10. Kakanin and food props.

**Villagers (sketches):**
- **Lola Ines** (offscreen until the finale). She writes a letter every week (cheap, warm, mystery-bearing content). Her handwriting shakes more in the habagat months. She arrives on the first ferry for the fiesta.
- **Mang Teroy**, the fisherman who never left. He lives on stilts at the daungan and insists the fog is "just weather". Gruff, owes Lola a debt he won't name. Teaches fishing and fixes the bangka.
- **Aling Bining**, the first to return. She reopens the sari-sari store, and her *listahan* (credit ledger) records who lived in which house, so it doubles as the quest guide for whom to bring back. Quietly forgives every old debt in it.
- **Junie**, 16, sent "home" from Manila for the summer by OFW (overseas worker) parents, to an island he's never lived on. No signal. Becomes the barrio's photographer and chronicler. His arc is the player's mirror: where is home when your family is everywhere?
- **Ka Nuno**, the elder of the mound (inspired by *nuno sa punso*, the folk spirit of earth mounds). Tiny, grumpy, fiercely protective of the soil, secretly delighted by good manners. Teaches pasintabi. *A neighbour, not a monster.*

**Seasons and festivals** (gameplay seasons that loosely follow the Filipino climate year; Sensei to validate):
- **Tag-init** (hot, dry): a flower month with a procession of garden arches.
- **Habagat** (southwest monsoon rains): the storm vigil, a bayanihan day to secure roofs, and the bonfire stories that follow.
- **Tag-ani** (harvest): the **Pista ng Ani** (harvest fiesta) with perya games, handaan feast tables and the entablado show; then **Undas**, candles at the old cemetery, a quiet mystery beat about who left.
- **Amihan** (cool northeast wind): kite-flying on the bantayan cliffs and **Pasko**: parol-making, lights across the plaza, Lola's letters about the Christmases she remembers.

**Risks (honest):**
- **Representation.** "Filipino" isn't one culture. Recommend a *fictional* island in an unnamed lowland region, with Tagalog as the base language and maybe one or two regional touches Sensei personally knows. Don't import Cordillera heritage wholesale: terraces stay "small hillside terraces", not Ifugao *payyo*.
- **Religion.** A real barrio fiesta is usually a patron-saint feast. Recommend a community harvest fiesta, any chapel as a quiet landmark only, and no religious mechanics. This is Sensei's call.
- **Asset load.** The identity hinges on 3–4 new hero assets (bahay kubo, bangka, balete, parol). Without them it falls back to a European castle town with palms.
- **The noel snow set goes unused** apart from recolours. That is fine but wasteful.
- **Bayanihan crowd scenes** need character animation (the costliest gap). Ship rig-less first.
- **International players** need a light glossary. Too many untranslated words make it hard to follow; too few make it a costume.
- **Overlap with Sensei's other folklore projects.** Keep this one about home and land, not spirits-as-plot-device.

---

### Concept 2: KEEPER OF SMALL WEATHERS *(invented fantasy culture)*: fallback

**Hook:** The island's weather-keepers vanished and left each corner stuck in a single season. Ring the old bells back to life and teach the year to turn again.

**Premise.** A century-old letter of apprenticeship finally reaches you. It is from the Weatherwrights of Vellen Isle, a people who *tended* weather the way others tend gardens: they rang four bell-towers to call each season in turn. You arrive and find no Wrights, a cracked great bell, and an island split into **four weather pockets frozen in place**:
- **North:** endless snow (noel set).
- **East:** permanent amber autumn (orange and bare trees).
- **South:** a summer beach that never cools (beach-2).
- **West:** a spring garden where the rain never stops.
Your farm sits on the one thin, uncertain strip where they meet.

**Mystery spine.**
- *Hidden:* The Wrights didn't leave. When the great bell cracked, the four last Wrights each bound themselves *into* a season to keep it alive. The pockets are them, holding on.
- *Revealed:* Restoring each bell-tower (castle towers plus construction scaffolds) thaws one pocket into the normal cycle and frees one Wright as a faint, kind presence. Each one leaves a verse of the recasting song.
- *Resolves:* Recast the great bell with materials from all four seasons. The Wrights finally let go and become the island's ordinary weather. You become the first Weatherwright of a turning year.

**Emotional core.** Letting things change. Holding on to a season isn't the same as loving it. Endings are what make the next season possible.

**Signature mechanic: weather pockets and weather jars.** Each pocket grows only its own season's crops, so early on you farm *across* the island's climates. A crafted **weather jar** bottles a little weather: spring rain waters a plot, winter frost sweetens roots, summer heat ripens fruit, autumn wind dries the harvest. Carry it back to the farm. After the bells are restored, the island cycles normally and the jars become a greenhouse-style tool for growing out of season.

**Uses existing packs:**
- *noel* (almost all of it): snow pines, snowy rocks and logs, chalets, ice cave, sleds, snowmen, penguins, string lights.
- *nature:* `pack-tree-04`, `tree-07..09` orange trees and `tree-10..13` bare trees for autumn; flowers and grass for spring.
- *golf:* `obstacle-12` flowery arch, vine fences and terraces for the spring gardens.
- *beach-2* for the summer pocket.
- *castle-low-poly:* towers as bell-towers, windmills (animated), houses for the Wright village.
- *medieval-dungeon:* the bell foundry under the great tower.
- *construction:* scaffolds.

**Key asset gaps:**
- Bells and a bell-frame.
- Weather jar and VFX: rain, snow and heat-shimmer particles *per zone*.
- A season-tint shader with zone masks.
- Characters and crops (shared gaps).

**Villagers:**
- **Amabel Rook**, the miller. Her windmill only turns in the autumn pocket, so she has milled the same October for 40 years.
- **Hesk Tallow**, the lamplighter. Keeps time by candle-length because every clock on Vellen stopped.
- **Sister Ninde**, a hermit in a winter chalet who has forgotten what green looks like.
- **Oro**, a beach child who has never seen snow and keeps trying to mail sand to the north.
- **The Committee**, the noel penguins: a colony that waddled into the winter pocket and has strong opinions about thawing it.

**Seasons and festivals:** each freed bell creates a festival.
- **First Thaw Lanterns** (spring).
- **Long-Light Regatta** with the sailboats and raft (summer).
- **Ember Harvest** (autumn).
- **Frost Fair** on the frozen pond (winter).
- The finale, **The Turning**, when all four bells ring in sequence.

**Risks:**
- Most content-heavy at the start: four biomes have to exist before the island feels whole.
- Locked seasons can fight a normal farming calendar, which the Game Designer must solve.
- Per-zone weather VFX is the heaviest graphics load on a phone.
- "Eternal winter" premises are familiar. It must stay about tending, not a curse.
- Less connected to Sensei's personal interests.

---

### Concept 3: LOW TIDE POST *(tide and letters, a coastal epistolary)*

**Hook:** Reopen a tiny island post office where the tide decides which paths exist today, and deliver letters that arrive forty years late.

**Premise.** You are sent to close down a postal route nobody uses: a tidal island linked to the mainland only by a low-tide causeway. In the shuttered post office you find a sack of undelivered letters. Every low tide, a new **bottle letter** washes up from the lighthouse islet, which you can't yet reach. You decide not to close the route.

**Mystery spine.**
- *Hidden:* The bottle letters are from Sola, the lighthouse keeper's daughter, written forty years ago to the girl she loved in the village. When the lighthouse went dark they were cast into a slow circular current, and now they are finally coming ashore.
- *Revealed:* Delivering each letter restores the house of the person named in it. Each reply fills in the story. Repairing the causeway, the tidepools and finally the lighthouse lets you reach the islet.
- *Resolves:* The last letter goes to Mira, now the elderly village baker, who has quietly baked one extra loaf every day for forty years. Bittersweet and gentle: a message that arrives late still matters.

**Emotional core.** Connection across time and distance, and the courage to send the message anyway. Quietly diaspora-shaped without being culture-specific.

**Signature mechanic: the tide clock.** The sea rises and falls on a visible daily schedule. Low tide exposes sandbars, tidepools (foraging), a sea cave and the causeway. High tide floods them and brings bottles and fish inshore. Your day is planned around the tide like a farmer plans around the sun, which suits real 3D (a water plane moving vertically is cheap and striking). **Letters** are the relationship system: you write, deliver and receive replies. They are cheap text content that a solo developer can produce at scale.

**Uses existing packs:**
- *beach-2* (heavily): docks, boats, rowboat, cabins, coral, seaweed, buoys, fishing gear, shops.
- *castle-low-poly:* `castle-tower-02` repainted as the lighthouse, houses, lanterns.
- *noel* `mailbox` and street-furniture benches and lamps.
- *medieval-dungeon* for the sea cave.
- *nature* for inland plots and gardens.
- *golf* blocks for the rocky tiers of the islet.

**Key asset gaps:**
- A proper lighthouse.
- Post office props: sorting shelves, letters, satchel.
- Bottle.
- Tidepool creatures.
- A tide-aware water and shore shader (engineering, not art).

**Villagers:**
- **Mira Halloway**, baker, the letters' intended recipient, who never says why she stayed.
- **Tobin**, the ferry boy who reads tides by the colour of the water.
- **Old Ansel's ledger**: the previous postmaster, gone, present only through dry margin notes.
- **Sola's grandniece**, who arrives mid-game looking for a family story she only half-knows.

**Seasons and festivals:**
- **Spring Tide Day** (the year's lowest tide: walk to the islet early).
- **Bottle Night** (everyone writes to the sea).
- **Storm Week** (high water, storm prep).
- **Lamp Night** (the lighthouse relit).

**Risks:**
- Farming is secondary to delivery and the tide, so the farming-sim promise must be protected.
- The tide schedule can feel restrictive to busy players.
- A melancholy tone could tip from cozy into sad.
- Overlaps thematically with Concept 1's homecoming. Concept 1's restoration could borrow this tide mechanic as an option.

---

### Comparison at a glance

| | 1 Pasintabi | 2 Small Weathers | 3 Low Tide Post |
|---|---|---|---|
| Distinct identity | ★★★★★ | ★★★★ | ★★★ |
| Fit to Sensei's interests | ★★★★★ | ★★★ | ★★★★ |
| Fit to existing assets | ★★★ (needs 3–4 hero assets) | ★★★★★ | ★★★★ |
| Solo-dev content cost | Medium | High (4 biomes early) | Low–medium (letters are text) |
| Phone performance risk | Low (fog = cheap) | Higher (per-zone VFX) | Low–medium (tide shader) |
| Builds on owner sketch | Yes, with a twist | Loosely | Loosely |

---

## Appendix B: Island layout for "Pasintabi"

**Scale:** island bounding box **80 × 64 tiles** (1 tile = 1 m), with about **3,300 m² of walkable land**, plus an islet. With walking at about **4 tiles/s** (Game Designer to tune), crossing the island east to west (~74 tiles) takes about **19 s**. A daily farm → plaza → harbour → farm loop is about 75 tiles, roughly 20 s. That is small enough to build solo and stream as one continuous scene. The grotto is a separate small interior scene.

### Areas

| # | Area | Purpose | Main assets | Size (tiles) |
|---|---|---|---|---|
| 1 | **Bukid ni Lola** (Lola's farm and house) | Home, crops, crafting. The bahay kubo starts overgrown. | New bahay kubo; nature plant-ruins, bramble, logs, flowers; golf raised beds; construction tools; dungeon chest (Lola's baul) | 20×18; starting plot 12×8, expands to 20×12 |
| 2 | **Población / Plaza** | Social hub: sari-sari store, bahay na bato row, plaza well, entablado stage, perya ground at fiestas | castle red/blue houses, fountain, lanterns, flags-as-banderitas; street-furniture benches and lamps; noel string lights; casino dice and wheel | 20×16 |
| 3 | **Daungan** (harbour) | Arrival point; fishing; talipapa market; stilt houses; returning ferry | beach-2 docks, cabins, shops, rowboat, boat-01, fishing gear, buoys, life-guard chair | 20×10 + docks |
| 4 | **Gubat ng Balete** (forest) | Foraging, wood, the balete and Ka Nuno's mound (pasintabi tutorial) | nature pines, trees, bramble, logs, rocks; hero balete (new) | 24×18 |
| 5 | **Hagdan-hagdang Bukid** (hillside terraces) | Second farming tier (rice and water crops); the old mill | golf modular blocks (2–6 m tiers), castle windmill (animated), vine fences | 24×16, rising |
| 6 | **Bantayan Cliffs** | Spanish-era watchtower and kuta ruins; the fog beacon; kite field in amihan | castle watchtower, tower-02, walls (sunk, overgrown with plant-ruins), braziers; golf cliff blocks | 16×18, about 8 m high |
| 7 | **Kuweba ng Capiz** (grotto) | The mystery's heart: the diwata and the island's memory | dungeon door-frame, columns, urns, mural-lamp, torches; noel ice-pillar/arch/cave **recoloured to capiz/pearl** | Interior, about 20×14 |
| 8 | **Tagong Cove** | Coral cove; foraging and fishing; grotto entrance at low water; fiesta-night bonfire | beach-2 coral, seaweed, palms with rocks (`palm-tree-11..13`), picnic tables | 18×10 |
| 9 | **Pulo** (islet, late) | Lola's old parol shrine; final pages; reached by a sandbar | beach-2 palms, broken-raft; new parol | 12×8 + 12-tile sandbar |

### ASCII map (plan view, north up; the iso camera views it at 45°)

```
       x: 0         20        40        60        80   (tiles, 1 char = 2 m wide, 1 row = 4 m)
  z  0 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  z  4 ~~~~~~~~~~~~~TT........====~~~~~~~~~~~~~
  z  8 ~~~~~~~~~TTTTTT""""""""========~~~~~~~~~
  z 12 ~~~~~~T*TTTTTTT""""""""====[5]====~~~~~~
  z 16 ~~~~TTTTTT[4]TT""""""""============.~~~~
  z 20 ~~~TTTTTTTTTTTT""""""""|===========..~~~
  z 24 ~~.."""""+""""""""""++"|""""""^^^^^^^^~~
  z 28 ~~.FFFFFFFFFF""##########"|"""^^^^^^B^~~
  z 32 ~~.F[1]FFFFFF""##[2]#####"|+++^^^^^^^^~~
  z 36 ~~.FFFFFLFFFF++#####o####"|"""^^[6]^^^~~
  z 40 ~~~FFFFFFFFFF""###E######"|"""^^[7]^^~~~
  z 44 ~~~~FFFFFFFFF""""+""""""""|.......G.~~~~
  z 48 ~~~~~~.."""""hhhh+hhhhh"""|...[8].~~~~~~
  z 52 ~~~~~~~~~..."hh[3]hhhhh"""|....~~~~~~~~~
  z 56 [9]~~~~~~~~~~hhhhhhHhhh....~~~~~~~~~~~~~
  z 60 ~...P..:::::~~~~~~~H~~~~~~~~~~~~~~~~~~~~
  z 64 ~~~~~~~~~~~~~~~~~~~H~~~~~~~~~~~~~~~~~~~~

Legend:
  ~ sea   . sand   " grass/meadow   T forest   = terraces (stepped)   ^ cliffs/headland
  F farmland   # población   h daungan (stilts/market)   H dock/pier   | creek (terraces → sea)
  + main paths   : low-tide sandbar   * balete + Ka Nuno's mound   L Lola's bahay kubo
  o plaza well   E entablado stage   B bantayan   G grotto mouth (under [6], below [7])   P parol shrine
  [1] Farm  [2] Plaza  [3] Daungan  [4] Forest  [5] Terraces  [6] Bantayan  [7] Grotto (interior)
  [8] Cove  [9] Islet
```

### Travel distances (along paths, tiles; at ~4 tiles/s)

| From → To | Tiles | ≈ Time |
|---|---|---|
| Dock [3] → Plaza well [2] | 24 | 6 s |
| Plaza [2] → Lola's house [1] | 26 | 7 s |
| Farm [1] → Balete [4] | 24 | 6 s |
| Plaza [2] → Terraces base [5] | 20 (+ ~10 of steps) | 8 s |
| Plaza [2] → Bantayan [6] | 30 (+ ~10 of switchback stairs) | 10 s |
| Plaza [2] → Cove [8] | 28 | 7 s |
| Cove [8] → Grotto mouth [7] | 10 | 3 s |
| Daungan [3] → Islet [9] via sandbar | 30 | 8 s |
| Farm [1] → Bantayan [6] (farthest everyday trip) | ~60 | 15 s |

No everyday trip should take more than ~15 s, so fast travel isn't needed. A late-game bangka ride (Daungan ↔ Cove ↔ Islet) adds a scenic shortcut, not a necessity.

### Unlock order and gating

| Step | Unlocks | Gate (what the player does) | Story beat |
|---|---|---|---|
| Day 1 | [3] Daungan, [2] Plaza (mostly boarded up), [1] Farm | Arrive on Mang Teroy's bangka; walk to Lola's house | First letter from Lola; fog is thick |
| 1 | [4] Forest | Clear the bramble on the north path (axe). First **pasintabi** at Ka Nuno's mound. | Tutorial for the signature verb; first fiesta-book page |
| 2 | Plaza services | Restore the plaza well and the sari-sari store (planks, stones). **Aling Bining returns.** | Ledger of former residents = guide to who comes back next |
| 3 | [5] Terraces | Build the creek footbridge and unclog the irrigation channel (bayanihan task with 2 villagers) | Water returns to the terraces; rice/water crops; second farm tier |
| 4 | [8] Cove | Repair the coastal path past the creek mouth (shovel + stones) | Coral, new fish, bonfire site |
| 5 | [6] Bantayan | Rebuild the cliff stairs (ladder + planks); relight the brazier at night | Fog visibly recedes past the reef; the ferry is seen offshore for the first time |
| 6 | [7] Grotto | At low water after the bantayan is lit, the grotto mouth is reachable from the cove; pasintabi at the threshold | Meet the diwata; the real reason for the fog |
| 7 | [9] Islet | Lowest tide of Amihan: sandbar walk to Lola's parol shrine | Final page; prepare the first fiesta; Lola comes home |

Each gate needs a tool, materials *and* (from step 3 onward) befriended villagers, so farming, gathering and relationships all feed restoration. That is Sensei's loop (Explore → Gather → Farm & craft → Restore → Unlock).

### How the island visibly changes

1. **Fog ring.** A fog bank hugs the coast on Day 1 (you can't see the horizon). Each major restoration pushes it out. After the bantayan, the mainland silhouette and the ferry appear. After the finale, the sky is clear. This is a single global parameter: cheap, and readable on a phone.
2. **Colour grading.** The island starts slightly desaturated and warms toward full palette as restoration progresses (Graphics Engineer to implement; tie to the same progress value).
3. **Building stages.** Every restorable structure has 4 states: *overgrown* (nature plant-ruins, bramble, boarded) → *scaffold* (construction planks, bricks, wheelbarrow) → *restored* → *lived-in* (string lights, potted plants, laundry, a villager at the door).
4. **People.** The ferry (or Teroy's bangka) brings one returning household per milestone. The plaza fills over the year, from 1 neighbour to about 10.
5. **Nature.** Pasintabi blessings leave permanent marks: firefly clusters, flower rings, a spirit lantern at spots you spared.
6. **Sound** (Audio, later): from wind and surf only, to roosters, karaoke from a far house, and plaza chatter.

### Buildability notes (solo, phone browser)

- One continuous outdoor scene with distance culling; the grotto is a separate interior scene. About 9 areas means about 9 chunks to build and test.
- Heights are capped at about 8 m (headland) so the fixed iso camera never hides the player. Terraces step 1–2 m per tier using golf blocks.
- Vegetation and props are instanced. Hero assets (balete, bantayan, bahay kubo) are the only unique silhouettes, so they work as navigation landmarks visible from anywhere.
- Build order suggestion for Phase 2: [1] Farm + [2] Plaza + [3] Daungan first (the Day 1 slice), then add one area per milestone.
