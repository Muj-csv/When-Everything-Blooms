# WORLD: concepts, island and culture (Isla, codename)

Owner: World Designer + Creative Writer. Status: **Phase 1 draft for Sensei. The owner has NOT chosen a concept yet (R-01).**
Binding inputs: Chief Architect rulings R-01, R-08, R-10, R-11. Core systems (restoration, farming, day, input, save) are concept-agnostic and live in `GAME_DESIGN.md`; this file holds only concept content.
**Every Tagalog or Taglish line here is a draft for Sensei to validate or rewrite.** English glosses are given so he can judge the meaning, not the wording.

## 1. The three concepts at a glance

| | **Pasintabi** (Chief Architect's recommendation) | **Keeper of Small Weathers** | **Low Tide Post** (fallback) |
|---|---|---|---|
| Hook | Return to Lola's island barrio, which its own spirits hid in fog. Ask permission before you change anything, and bring the people home. | The weather-keepers vanished and left each corner of the island stuck in one season. Ring the bells back and teach the year to turn. | Reopen a tiny island post office where the tide decides which paths exist today, and deliver letters forty years late. |
| Why this isn't Stardew | You don't inherit a farm to optimise. You come home to a place that remembers you, and every change starts by asking: *tabi-tabi po*. | Instead of waiting for the calendar, you carry weather across the island in jars until the year learns to turn again. | The tide, not the clock, decides where you can walk, and your friendships are late letters you finally deliver. |
| Identity | **High.** A lowland Filipino barrio seen from the inside; rare in the genre and close to the owner's interests. | **Medium.** Invented culture; the frozen-seasons premise is familiar. | **Medium.** Distinct verbs; neutral coastal setting. |
| Asset fit | **Medium.** About 9 packs, re-read through the culture. Identity rests on new models (bahay kubo first). | **High.** Noel, autumn trees and beach cover most of it. | **Medium-high.** Beach-2 carries it; a castle tower becomes the lighthouse. |
| Licence dependence | **Lowest for identity** (the new hero models have known licences), widest in breadth; losing one pack means a swap. 0.3 uses 4 packs. | **Highest.** Its identity is noel + nature autumn; one bad licence removes a pocket. | **Medium-high**, concentrated on beach-2. |
| 0.3 slice cost | **Low-medium.** 1 hero model (2-day time-box, cabin fallback); fog is one global value. Everything else is R-08 Must work anyway. | **High.** The hook needs a visible frozen pocket and a jar; jars and weather collide with R-08 Won't (rain, crafting, seasons). | **Medium.** The hook needs a two-state tide path, which is not an R-08 Must; letters are cheap text. |
| First restoration (0.3) | Lola's bahay kubo | The farm bell-post | The post office porch and mailbox |
| Main risks | Cultural representation (high, handled by the §8 checklist); depends on the kubo model; Tagalog validation costs owner time. | Scope (4 biomes before it feels whole); per-zone VFX on phones; weakest link to the owner's interests. | Farming becomes secondary; tides can feel restrictive; melancholy can tip into sad; one-pack dependency. |
| Phone performance risk | Low | High | Low-medium |

## 2. Pasintabi (recommended, written in full)

### 2.1 Premise
You are Lola Ines's city-raised grandchild (*apo*) and have never seen her home island. Lola is alive but too frail to travel. She asks you to "open the house before the rains". The ferry company dropped the island from its route years ago; only Mang Teroy's bangka still crosses, through a fog that never seems to lift. The island is fictional, in an unnamed lowland region (R-11).

### 2.2 Mystery spine
- **Hidden:** thirty years ago a run of typhoon years emptied the barrio; families left for the city and abroad. The island's spirits had a quiet agreement with the barrio: the people asked permission and kept the harvest fiesta, and the island sheltered them. With no one left to keep it, the spirits did the only kind thing they knew: they hid the island in fog so it would not be taken or spoiled while it waited.
- **Revealed:** each restoration ends in a **Remember card**: a memory the place gives you of a life you never saw. That is the hook from minute 15: *how can you remember this?* Cards and the loose pages of Lola's *libro ng pista* (fiesta book: who cooked, sang and carried what) slowly show that Lola was the last keeper of the agreement and left believing she had failed the island.
- **Resolved:** you relight the bantayan and enter the capiz grotto, where the diwata keeps the island's memory. It does not ask you to fix anything; it asks you to hold the fiesta again. The fog lifts, the ferry returns, Lola comes home for the first fiesta in thirty years, and you become the one who asks permission now.

### 2.3 Emotional core and tone rules
Homecoming and *utang na loob* to a place and a family. Leaving was not a betrayal; coming back is not a duty.
- Culture lives in routines and verbs (asking permission, the sari-sari credit ledger, merienda, letters), not in scattered icons.
- Spirits are neighbours with their own wants, never monsters and never quest dispensers. Courtesy is rewarded; rudeness is never harshly punished.
- Emigration and OFW life are shown as necessity and love: no tragedy porn, no guilt for leaving.
- Gentle mystery: every answer opens a kinder question. No horror beats.

### 2.4 Signature mechanics
1. **Pasintabi (hold to ask).** Before cutting an old tree, clearing a mound or opening a ruin, hold interact to say *"Tabi-tabi po"* ("excuse me, please make way"). Small lights show whether something lives there. Honouring a request (move one tile over, leave the spot) gives a blessing: richer soil, a rare seed, fireflies. Skipping it costs at most a small mischief. Touch rules from S3: callout off, 400-500 ms ring, cancel on drag. **In 0.3 as one instance (Chief Architect ruling D-023, overriding the earlier reading of R-08):** the first touch on the overgrown bahay kubo is a real hold-to-ask with spirit lights and a one-line answer, no blessing system yet. The full mechanic arrives with the forest unlock (§4.5 step 4).
2. **Remember cards** (the concept-agnostic restoration payoff, `GAME_DESIGN.md`), voiced here as *the island remembering through you*.
3. **Bayanihan restorations (late).** Big projects (moving a house, raising the stage) need befriended villagers to show up. Needs the relationship system and crowd animation, so Phase 4 or later.

### 2.5 Villagers
| Name (draft) | Who | First appears |
|---|---|---|
| **Lola Ines** | Offscreen until the finale. Writes letters; her handwriting shakes more in the wet months. | 0.3: one letter (onboarding goal) |
| **Mang Teroy** | Fisherman who never left; stilt house at the daungan. Calls the fog "just weather". Owes Lola a debt he won't name. | 0.3: only his boat. 0.3.1: static villager (4-6 lines) |
| **Aling Bining** | First to return. Reopens the sari-sari; her *listahan* (credit ledger) records who lived where, so it guides who comes back next. Quietly forgives every old debt in it. | 0.4.x: her honesty note in 0.3, herself later |
| **Junie** | 16, sent "home" for the summer by OFW parents to an island he never lived on. No signal. Becomes the barrio's photographer. Mirrors the player: where is home when family is everywhere? | Phase 4 |
| **Ka Nuno** | Elder of the mound (from *nuno sa punso*). Tiny, grumpy, fiercely protective of the soil, secretly delighted by good manners. Teaches pasintabi. | As lights with the forest unlock; voice in Phase 4 |
| **The diwata** | Keeper of the island's memory in the capiz grotto. Form, name and voice are Sensei's call. | Finale |

### 2.6 Seasons and festivals (seasons are R-08 Won't for 0.3; model is an open question, §9)
Default proposal: **two gameplay seasons that follow the real lowland climate**, *tag-init* (dry) and *tag-ulan* (wet, habagat), with *amihan* (cool north-east wind) as weather flavour. This also fits the roadmap limit of "rain and one season change".
- **Pista ng Ani** (harvest fiesta): the community fiesta and the game's main festival. Perya games, handaan tables, a show on the entablado. No patron-saint mechanics (R-11).
- **Bagyo vigil** (tag-ulan): a bayanihan day to tie down roofs, then stories by the fire.
- **Araw ng Saranggola** (kite day, amihan): kites on the bantayan cliffs.
- **Owner's call, observance only, never mechanics:** *Undas* (candles at the old cemetery, a quiet beat about who left) and *Pasko* (parol-making, lights across the plaza).

## 3. First restoration in 0.3 (all three concepts)
All three use the concept-agnostic Repair flow: deliver materials → scaffold → repair → transformation moment → Remember card (DOM card, renderer still, about 3 lines). Material counts and prices belong to `GAME_DESIGN.md`. Target: about 15-20 min in, after arrive, till, plant, water, sleep, harvest, sell, buy.

| | Pasintabi | Keeper of Small Weathers | Low Tide Post |
|---|---|---|---|
| Structure | **Lola's bahay kubo** (the hero model) | **The farm bell-post** at the Wright cottage edge | **The post office porch and mailbox** |
| Why this one | It is home and the hero model at once; restoring it is the promise in Lola's letter. | The bell is the concept's verb in miniature. | Reopening the post is the premise. |
| States | overgrown (vines, roof holes, broken ladder) → scaffold (planks, ladder) → restored (fresh thatch, swept silong, lamp lit at night) | fallen post, cracked bell → scaffold → hung bell | boarded porch, rusted box → scaffold → open porch, working box |
| Materials (shape only) | wood from clearing + *pawid* (nipa thatch) bundles bought at the store | wood + rope | planks + a new hinge |
| Hero model | the kubo (cabin-01 + thatch fallback) | a small bell and frame | none needed (castle house + street-furniture mailbox) |

**Remember card drafts (≤3 lines each):**

*Pasintabi*
> You remember a fiesta you were never at.
> Smoke from this kitchen. A young Lola sets out one plate too many: "Para sa mga hindi natin nakikita." *(For the ones we cannot see.)*
> In the baul under the house, one loose page. Past the reef, the fog steps back.

*Keeper of Small Weathers*
> The bell rings once. Cracked, but it rings.
> You remember a voice you never heard: "One for thaw, two for sowing. Never ring the third."
> Beyond the hedge, the frozen snow creaks, as if it heard.

*Low Tide Post*
> The mailbox door clicks shut for the first time in forty years.
> You remember a girl on the causeway at low tide, holding a letter above her head to keep it dry.
> Across the water, the dark lighthouse blinks. Once.

Pasintabi flag for Sensei: the extra plate nods to food offerings for the unseen (for example *atang* in Ilocano practice). Decide whether that fits an unnamed lowland barrio or should become something else.

## 4. Pasintabi island
**Scale:** bounding box 80×64 tiles (1 tile = 1 m), one continuous outdoor scene; the grotto is a separate interior scene. Heights capped at about 8 m (headland) so the fixed iso camera never hides the player. Spike S1 loads the whole 80×64 greybox; gameplay is built only inside the 0.3 window.

### 4.1 Areas
| # | Area | Purpose | Main assets | Size (tiles) | Build |
|---|---|---|---|---|---|
| 1 | **Bukid ni Lola** (Lola's farm) | Home, crops, first restoration | **bahay kubo (new)**, nature plant-ruins, bramble, logs; construction tools/planks; dungeon urn as *tapayan* (water jar) | 20×18; starting plot 12×8 | **0.3** |
| 2 | **Población / Plaza** | Seed shop (honesty shelf), boarded bahay na bato, well, entablado | castle red/blue houses (boarded), fountain as well, lanterns | 22×16 | **0.3** (shop only) |
| 3 | **Daungan** (harbour) | Arrival, sell box, stilt houses, shuttered talipapa stall, pier | beach-2 cabins, shops, docks, rowboat (bangka stand-in) | 26×8 + pier | **0.3** |
| 4 | **Gubat ng Balete** (forest) | Foraging, wood, the balete and Ka Nuno's mound | nature trees, bramble, rocks; balete (new, later) | 22×18 | 0.4.x |
| 5 | **Hagdan-hagdang Bukid** | Second farming tier: small hillside terraces (not Ifugao heritage, R-11) and the old mill | golf modular blocks, castle windmill, vine fences | 24×16, rising | 0.5.x |
| 6 | **Bantayan Cliffs** | Old watchtower and kuta ruins; the fog beacon; kite field | castle watchtower, tower-02, sunk walls, braziers | 14×24, ~8 m | 0.5.x |
| 7 | **Kuweba ng Capiz** (grotto) | The diwata and the island's memory (interior scene) | dungeon columns, urns, door frame; noel ice set recoloured to capiz | ~20×14 interior | Phase 5 |
| 8 | **Tagong Cove** | Coral, fishing, fiesta bonfire, grotto mouth | beach-2 coral, seaweed, rock palms | 12×10 | 0.5.x |
| 9 | **Pulo** (islet) | Lola's old parol shrine, last page | palms, raft; parol (new) | 6×8 + sandbar | Phase 5 |

### 4.2 Master map (plan view, north up; 1 character = 2×2 tiles; the camera views it at 45°)
```
        0    10   20   30   40   50   60   70   80  (x, tiles)
  z= 0  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  z= 2  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  z= 4  ~~~~~......................~~~~~~~~~~~~~
  z= 6  ~~~.TTTTTTTTTTT"============.~~~~~~~~~~~
  z= 8  ~~."TTTTTTTTTTT"============"|..~~~~~~~~
  z=10  ~~."TTTTTTTTTTT"============"|""..~~~~~~
  z=12  ~~."TTTTTTTTTTT"====[5]====="|""""..~~~~
  z=14  ~~."TTTT[4]TTTT"============"|"""""".~~~
  z=16  ~~."TTTTTTTTTTT"============"|"^^^^^^.~~
  z=18  ~~."TTTTTTTTTTT"============"|"^^^^^^.~~
  z=20  ~~."TTTTTTTTTTT"============"|"^^^^^^.~~
  z=22  ~~."TTTTTTTTTTT""""""+"""""""|"^^^^B^.~~
  z=24  ~~.!-----+-----------+------!|"^^^^^^.~~
  z=26  ~~.!""*""+"""""""""""+""""""!|"^^^^^^.~~
  z=28  ~~.!"""""+""""""###########"!|"^[6]^^.~~
  z=30  ~~.!"FFFFFFFFF""##S########"!|"^^^^^^.~~
  z=32  ~~.!"FFLFFFFFF""###########++|"^^^^^^.~~
  z=34  ~~.!"FFFFFFFFF++#####o#####"!|"^^^^^^.~~
  z=36  ~~.!"FFFFFFFFF""###########"!|"^^^^^^.~~
  z=38  ~~.!"FFF[1]FFF""###[2]##E##"!|"^^^^^^.~~
  z=40  ~~.!"FFFFFFFFF""###########"!|""""G[7]~~
  z=42  ~~.!"FFFFFFFFF""###########"!|".....".~~
  z=44  ~~.!""""""""+"""""""+"""""""!|".....".~~
  z=46  ~~.!"""""""""+""""""+"""""""!|".[8].".~~
  z=48  ~~~!."""""""""hhhhhhhhhhhhh"!|".....".~~
  z=50  ~~~!~.....""""hhhhh$hh[3]hh"!|".....".~~
  z=52  ~~~!~~~~~~..."hhhhhhhhhhhhh"!|.......~~~
  z=54  ...!~~~~~~~~~.......H.......!~~~~~~~~~~~
  z=56  .P.!::::::::::~~~~~~H~~~~~~~!~~~~~~~~~~~
  z=58  .".!~~~~~~~~~~~~~~~~Hb~~~~~~!~~~~~~~~~~~
  z=60  [9]!~~~~~~~~~~~~~~~~H~~~~~~~!~~~~~~~~~~~
  z=62  ~~~!------------------------!~~~~~~~~~~~
```
Legend: `~` sea · `.` sand · `"` grass · `T` forest · `=` terraces · `^` cliffs · `F` farm · `#` población/plaza · `h` daungan stilt houses · `H` pier · `|` creek · `+` path (beyond the slice: blocked in 0.3) · `:` sandbar (appears late) · `*` balete · `L` Lola's bahay kubo · `S` sari-sari · `o` well · `E` entablado · `$` sell box · `b` bangka · `B` bantayan · `G` grotto mouth · `P` parol shrine · `[n]` area. **`!` and `-` frame the 0.3 slice: x 8-55, z 26-61 = 48×36 tiles, areas 1-3.** Outside it: fog plus colliders.

### 4.3 The 0.3 slice in detail (1 character = 1 tile wide × 2 tiles tall)
```
        8         18        28        38        48     55  (x, tiles)
  z=26  TTTTT*TTTTTTT"""""""""""""""""""""""""""""""""""
  z=28  ..""""""""""""""""""""""_###################_"""
  z=30  ..""""""""""""""""""""""_SSSS________________"||
  z=32  ..""""KKKK"u""""""""""""_SSSS________________"||
  z=34  ..""""KKKK""""""""""""""__________o__________"||
  z=36  .."""""l""++++++++++++++_____________________"||
  z=38  ..FFFFFFFFFFFF""""""""""_______________EEEE__"||
  z=40  ..FFFFFFFFFFFF""""""""""_______________EEEE__"||
  z=42  ..FFFFFFFFFFFF""""""""""_____________________"||
  z=44  ..FFFFFFFFFFFF""""""""""""""""""++""""""""""""||
  z=46  ..""""""++++++++++++++++++++++++++""""""""""""||
  z=48  ......................hhhhhhh"""++tthhhhhh""""||
  z=50  ..~~~~~~~~~~~~~~~~~~..hhhhhhh.$.....hhhhhh..."||
  z=52  ~~~~~~~~~~~~~~~~~~~~..hhhhhhh...HH...........~~~
  z=54  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HH~~~~~~~~~~~~~~
  z=56  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HH~~~~~~~~~~~~~~
  z=58  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HHbbb~~~~~~~~~~~
  z=60  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~HA~~~~~~~~~~~~~~
```
Legend as above (here `F` is the 12×8 starting plot), plus `K` bahay kubo (4×4, stilts) · `l` its ladder · `u` tapayan (full water jar) · `_` packed-earth plaza · `t` shuttered talipapa stall · `A` arrival (end of pier) · `||` creek beyond the east collider. North row = forest edge, visible but walled by bramble and fog.

**What each spot does in 0.3** (no talking villager, no crafting, R-08):
- **Arrival (A):** Day 1, 15:00. Mang Teroy's bangka (rowboat stand-in) drops you and leaves; he is never shown talking.
- **Lola's letter** on the kubo door is the onboarding goal (static text card). Draft: *"Apo, buksan mo ang bahay bago dumating ang ulan. Nasa baul sa silong ang mga binhi. Magpasintabi ka. — Lola"* ("Grandchild, open the house before the rains come. The seeds are in the chest under the house. Ask permission first.")
- **Baul in the silong** (the space under the stilts): starter seeds and hoe. Day 1 you sleep on a *banig* (woven mat) in the silong; after the restoration you sleep inside.
- **Tapayan (u):** the water source for watering. It is already full; in 0.3.1, rain refills it.
- **Sari-sari honesty shelf (S):** the seed shop and the *pawid* bundles. A note from Aling Bining: take what you need, leave the money in the tin. Her nephew sends stock on Mang Teroy's runs.
- **Sell box ($):** Mang Teroy's *banyera* (fish tub) at the pier foot; he takes produce to the mainland market.
- **Inspect only, teasers:** the balete stand-in (`tree-06` scaled), the boarded well (restoration 2-3), the boarded entablado, shuttered talipapa.

### 4.4 Travel times (at an assumed 4 tiles/s; the speed itself is a `GAME_DESIGN.md` value)
| Trip | Tiles | ≈ Time |
|---|---|---|
| Pier end → sell box | 12 | 3 s |
| Pier → kubo | 34 | 8 s |
| Kubo → plot | 2-8 | 1-2 s |
| Kubo → sari-sari | 20 | 5 s |
| Sari-sari → sell box | 24 | 6 s |
| Sell box → plot | 25 | 6 s |
| **Daily 0.3 loop** (plot → shop → sell → plot) | ~70 | **~18 s** |
| Plaza → terraces base (later) | ~23 incl. steps | 6 s |
| Plaza → bantayan (later) | ~46 incl. stairs | 12 s |
| Cove → grotto mouth (later) | 8 | 2 s |
| Daungan beach → islet via sandbar (later) | 26 | 7 s |
| Farm → bantayan (longest everyday trip) | ~60 | 15 s |
No everyday trip is over ~15 s, so there is no fast travel. A late bangka ride (daungan, cove, islet) is scenery, not a need.

### 4.5 Unlock order (build slots are suggestions; `ROADMAP.md` owns them)
| Step | Build | Opens | Restoration (type) | Story beat | Visible change |
|---|---|---|---|---|---|
| 1 | **0.3** | [1] [2] shop [3] | Lola's bahay kubo (Repair) | Remember card 1; page 1 | Fog notch 1; kubo lamp at night |
| 2 | 0.3.1 | full pier [3] | Daungan pier (Rebuild, overnight) | Mang Teroy speaks; the rains arrive | Bangka moors at dawn; fog notch 2 |
| 3 | 0.4.1 | plaza services [2] | Well + sari-sari (Repair) | Aling Bining returns; her ledger names who is next | Store lit, laundry, banderitas |
| 4 | 0.4.1 | [4] forest | Clear the north-path bramble; first **pasintabi** at Ka Nuno's mound | Hero balete replaces the stand-in on the same tile | Fireflies, flower ring at the mound |
| 5 | 0.5.x | [5] terraces | Creek footbridge + irrigation channel | Water returns to the terraces | Windmill turns |
| 6 | 0.5.x | [8] cove | Coastal path past the creek mouth | Bonfire site | New fish, coral |
| 7 | 0.5.2 | [6] bantayan | Cliff stairs; relight the brazier at night | The ferry is seen offshore | Fog recedes past the reef; mainland silhouette |
| 8 | Phase 5 | [7] grotto | Scripted: the lit beacon clears the rockfall at the grotto mouth | Meet the diwata; the reason for the fog | Capiz glow at the cliff foot |
| 9 | Phase 5 | [9] islet | Scripted: the sandbar rises for good after the grotto | Last page; Pista ng Ani; Lola comes home | Clear sky |
No tide system: steps 8-9 use one-way scripted reveals (Skeptic mitigation, accepted). From step 3 on, gates may add befriended villagers only once the relationship system exists.

### 4.6 How the island visibly changes
1. **Fog ring.** One global value with about 9 notches, one per step. Day 1: no horizon. After the bantayan: mainland and ferry. Finale: clear sky. No volumetrics.
2. **Building states.** Every restorable structure: overgrown → scaffold → restored → lived-in (lamp, laundry, plants, later a villager at the door).
3. **People before villagers.** Until talking villagers exist, a return is shown by the world (a lit store, laundry, a bicycle against a wall).
4. **Nature marks** (with pasintabi): fireflies, flower rings, spirit lanterns at spots you spared.
5. **Colour grade** (Artisan, later): slightly muted to full palette, tied to the same progress value.
6. **Sound** (later): wind and surf at first, then roosters, a far-off karaoke, plaza chatter.

## 5. Keeper of Small Weathers (summary)
- **Premise:** a century-late apprenticeship letter from the Weatherwrights of Vellen Isle, who rang four bell-towers to call each season. No Wrights remain; the great bell is cracked and the island sits in four frozen pockets (north snow, east amber autumn, south endless summer, west rain-soaked spring). Your farm is the thin strip where they meet.
- **Mystery spine:** the last four Wrights bound themselves into the seasons to keep them alive. Each restored bell-tower thaws one pocket and frees one Wright as a kind presence with a verse of the recasting song. Recast the great bell; they let go and become ordinary weather.
- **Signature mechanic:** pockets grow only their own season's crops; a weather jar carries a little weather back to the farm (rain waters, frost sweetens, heat ripens, wind dries).
- **Villagers:** Amabel Rook (miller milling the same October for 40 years), Hesk Tallow (lamplighter who keeps time by candle), Sister Ninde (winter hermit), Oro (beach child mailing sand north), The Committee (noel penguins against thawing).
- **Festivals:** First Thaw Lanterns, Long-Light Regatta, Ember Harvest, Frost Fair; finale The Turning.
- **0.3 equivalent:** farm strip, one winter pocket shown as static snow ground (no falling-snow effect), the bell-post Repair. The jar waits for 0.3.1+, so in 0.3 the hook is only visual.

## 6. Low Tide Post (summary; fallback)
- **Premise:** sent to close a dead postal route to a tidal island reached by a low-tide causeway, you find a sack of undelivered letters, and every low tide a bottle letter washes in from the dark lighthouse islet. You don't close the route.
- **Mystery spine:** the bottle letters are from Sola, the lighthouse keeper's daughter, written forty years ago to the girl she loved. Each delivery restores the named person's house; replies fill in the story; the causeway, tidepools and lighthouse lead to the islet. The last letter goes to Mira, the elderly baker who has baked one extra loaf every day for forty years.
- **Signature mechanic:** the tide clock (low tide opens sandbars, tidepools, a sea cave; high tide brings bottles and fish) and letters as the relationship system.
- **Villagers:** Mira Halloway (baker), Tobin (ferry boy who reads tides by colour), Old Ansel (gone postmaster, present in margin notes), Sola's grandniece (arrives mid-game).
- **Festivals:** Spring Tide Day, Bottle Night, Storm Week, Lamp Night.
- **0.3 equivalent:** the post office, one path that a two-state tide floods (morning low, evening high; no continuous simulation), three letters, the porch Repair. Seeds come from a mail-order catalogue at the counter; the mail boat's crate is the sell box. The two-state tide would be a scope addition the owner must accept.

## 7. Hero assets for Pasintabi (priority order; only P0 is allowed in 0.3, R-08)
| P | Asset | Build | Notes | Fallback |
|---|---|---|---|---|
| **P0** | **Bahay kubo** | **0.3** | ~4×4 tiles on ~1 m stilts, steep thatch roof, sawali (woven bamboo) walls, ladder, open silong. One mesh; overgrown and scaffold states come from plant-ruins and construction props. Must read at phone size from the iso angle. 2-day time-box. | beach-2 `cabin-01` + thatch-coloured roof material (`IslaMaterial`) |
| P1 | Bangka (outrigger) | 0.3.1 | Moors at the rebuilt pier | beach-2 `rowboat` |
| P1 | Balete with hanging roots + mound | 0.4.1 | Landmark visible island-wide | nature `tree-06` scaled |
| P2 | Sari-sari storefront (window grille, sign) | 0.4.1 | | castle small house + beach-2 `shop-01` |
| P2 | Bamboo kit (poles, fence, footbridge) | 0.5.x | | logs, golf vine fences |
| P2 | Parol (star lantern) | 0.5.2 | could be procedural | none |
| P3 | Kalabaw | Phase 4 (animals) | | deferred |
| P3 | Banderitas | festival | procedural strung flags | castle flags recoloured |
Small props (tapayan, banig, bilao, baul) are recolours or simple procedural shapes, not hero models. Local crops are procedural (R-08), not models. Characters are procedural (R-07). **0.3 pack list for the licence ledger:** nature, beach-2, construction, castle-low-poly; medieval-dungeon only if its ledger clears (else procedural jar and box). Nothing from the R-10 quarantine.

## 8. Culture checklist for Sensei (R-11; tick before any shared build with Filipino content)
- [ ] **Setting:** fictional island, unnamed lowland region; no real province or town named.
- [ ] **Language:** English UI with Tagalog flavour; at most 1-2 regional touches, chosen by Sensei from places he knows firsthand.
- [ ] **Every Tagalog/Taglish line** validated or rewritten by Sensei (suggestion for the Architect/Skeptic: a `tl_validated` flag in text data, so unvalidated lines are easy to find).
- [ ] **Fiesta:** a community harvest fiesta; no religious mechanics; any chapel is a quiet landmark only; Undas and Pasko in or out (owner's call).
- [ ] **Folk spirits:** *nuno sa punso* and the diwata as neighbours; softening the nuno (traditionally illness, here mischief) is a knowing choice.
- [ ] ***Tabi-tabi po*** shown as courtesy, never mocked, never punished.
- [ ] **Terraces** are "small hillside terraces", not Ifugao/Cordillera heritage; no borrowed sacred terms or rituals.
- [ ] **Diaspora/OFW** shown with dignity: necessity and love, no guilt for leaving.
- [ ] **Food, crops, tools, houses** are right for a lowland barrio and for the season.
- [ ] **Names and honorifics** (Lola, Mang, Aling, Ka, apo) used correctly.
- [ ] **Lola's voice and letters** rewritten by Sensei.
- [ ] **Banned icons:** jeepney as decoration, generic "tribal" patterns, sacred motifs from specific peoples, mixed-region symbol clutter, poverty as scenery, food-dare jokes.
- [ ] **Lola test** for every new item: would a lola from a real barrio recognise this, or only a tourist?
- [ ] **Glossary** below is complete for the build; 0.3 shows at most 6 inline meanings, no glossary system.
- [ ] **Each playtest asks:** "Did anything feel fake or touristy?"

## 9. Glossary stub (drafts; ✓ = Sensei validated)
| Term | Draft meaning | First build | ✓ |
|---|---|---|---|
| tabi-tabi po | "excuse me, please make way", said to unseen dwellers before disturbing a place | 0.3 (hold, D-023) | ☐ |
| pasintabi | the act of asking permission / excusing oneself | 0.3 (letter) | ☐ |
| apo | grandchild | 0.3 | ☐ |
| lola | grandmother | 0.3 | ☐ |
| bahay kubo | nipa hut: bamboo-and-thatch house on stilts | 0.3 | ☐ |
| silong | the space under a stilt house | 0.3 | ☐ |
| baul | wooden storage chest | 0.3 | ☐ |
| banig | woven sleeping mat | 0.3 | ☐ |
| tapayan | large clay water jar | 0.3 | ☐ |
| pawid | nipa thatch | 0.3 | ☐ |
| sari-sari | small neighbourhood variety store | 0.3 | ☐ |
| banyera | wide tub, here for the catch and produce | 0.3 | ☐ |
| bangka | outrigger boat | 0.3 (stand-in) | ☐ |
| daungan | harbour, landing place | 0.3 | ☐ |
| población | town centre | 0.3 | ☐ |
| Mang / Aling / Ka | honorifics for an older man / older woman / respected elder | 0.3.1 | ☐ |
| talipapa | small open-air market | 0.3.1 | ☐ |
| listahan | credit ledger | 0.4.x | ☐ |
| nuno sa punso | elder spirit of the earth mound | 0.4.x | ☐ |
| balete | strangler fig, traditionally home to spirits | 0.4.x | ☐ |
| bayanihan | the community working together, classically carrying a house | later | ☐ |
| utang na loob | a debt of gratitude | later | ☐ |
| diwata | nature spirit or guardian | later | ☐ |
| bantayan / kuta | watchtower / fort | later | ☐ |
| entablado / perya | stage / travelling fair | later | ☐ |
| Pista ng Ani | harvest fiesta | later | ☐ |
| tag-init / tag-ulan / habagat / amihan | dry season / wet season / south-west monsoon / north-east wind | later | ☐ |
| parol / banderitas | star lantern / strung paper flags | later | ☐ |

## 10. Open creative questions for Sensei
1. **Concept (R-01):** Pasintabi, Keeper of Small Weathers or Low Tide Post? Nothing in 0.3 content starts until you choose.
2. **Title:** keep "Isla" as the codename and call the game "Pasintabi"? Or another title?
3. **Player character:** the roadmap excludes a character creator. Proposal: the player names the *apo*; the look is fixed by the S2 kit; text avoids gendered words (Tagalog *siya* helps). OK?
4. **Names:** keep Lola Ines, Mang Teroy, Aling Bining, Junie, Ka Nuno?
5. **Religion:** harvest fiesta only? A chapel at all? Undas and Pasko in or out?
6. **Seasons model:** two climate seasons (default proposal), or four gameplay seasons?
7. **Ka Nuno:** keep the softening from illness to mischief?
8. **The diwata:** form, name, how it speaks.
9. **Remember-card voice:** second person, "the island remembering through you". Right tone? And the extra-plate line (§3 flag).
10. **0.3 crops:** suggested pechay first (fast, leafy, easy to make procedurally) and talong as the Should second crop (purple fruit reads at phone size). Or kamote?
11. **Regional touches:** which 1-2, from places you know?
12. **Lola's arc:** she stays alive and comes home at the end. Keep that (it avoids the dead-grandparent trope)?
