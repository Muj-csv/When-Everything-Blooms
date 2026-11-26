# Round 3 Converge: World Designer + Creative Writer
Session: isla-phase1-20261127-0042 · 2026-11-27 · Read: CLAUDE.md, rulings.md (R-01, R-08, R-10, R-11), my R1/R2, skeptic-responds-to-world-designer.md. Doc written: `docs/design/WORLD.md`.

## World Designer Final Position: concepts, island, culture

**Revised recommendation:** Three concepts go to Sensei; he has not chosen. I back the Chief Architect's recommendation (**Pasintabi**) and fallback (**Low Tide Post**, which replaced Keeper of Small Weathers after the licence analysis). The 0.3 restoration is named per concept: **Lola's bahay kubo** (Pasintabi), **the farm bell-post** (Small Weathers), **the post office porch and mailbox** (Low Tide Post). Each has a ≤3-line Remember card draft. For Pasintabi the card is the hook: you "remember" a fiesta you were never at.

**Concessions made:**
- Slice is the ruling's ≤48×36 window (x 8-55, z 26-61) over areas 1-3, not my R2 40×40 farm corner. Plaza and Daungan are in it, but only as seed shop, sell box and arrival point.
- The first restoration is the bahay kubo, not the plaza well (Skeptic). The well moves to 0.4.1, so the one allowed hero model is also the payoff and the castle fountain isn't needed for it.
- The pasintabi hold verb is **not** in 0.3 (R-08). It is planned with the forest unlock (0.4.1); 0.3 has only a "Tabi-tabi po..." flavour toast and the word in Lola's letter.
- No tide system: the grotto and islet open by one-way scripted reveals (Skeptic mitigation).
- No talking villager in 0.3: the seed shop is Aling Bining's honesty shelf (note + coin tin) and the sell box is Mang Teroy's banyera.
- Seasons default to **two climate seasons** (tag-init / tag-ulan) instead of my R1 four. That fits the lowland climate and the roadmap's "one season change"; Sensei decides.
- Festivals reworked to avoid religious mechanics (R-11): Pista ng Ani is the main fiesta; my R1 flower procession (Flores de Mayo-like) is dropped; Undas and Pasko are observance-only and the owner's call.

**Non-negotiables:**
- R-11 culture checklist (WORLD.md §8) ticked by Sensei before any shared build with Filipino content; every Tagalog line stays marked as a draft until he validates it.
- Spirits are neighbours, never monsters; courtesy rewarded, rudeness never harshly punished; diaspora with dignity.
- One hero model in 0.3 (bahay kubo, 2-day time-box, `cabin-01` + thatch fallback). No R-10 quarantined asset anywhere in the world plan.
- Core systems stay concept-agnostic; concept content lives only in WORLD.md.

**Implementation notes:**
- 0.3 packs for the licence ledger first: nature, beach-2, construction, castle-low-poly; medieval-dungeon (urn as tapayan, chest as baul) only if its ledger clears, else procedural jar/box.
- Fog ring = one global value, about 9 notches (one per unlock step); 0.3 moves it one notch.
- Restoration states: overgrown → scaffold → restored → lived-in; the kubo's overgrown and scaffold states are prop overlays on one mesh.
- Assumed walk speed 4 tiles/s (GAME_DESIGN owns it): 0.3 daily loop ≈ 70 tiles ≈ 18 s; longest later trip ≈ 15 s; no fast travel.
- Suggest a `tl_validated` flag on text data so unvalidated Tagalog is easy to find (Architect/Skeptic decide enforcement).
- Placement is final-map placement: the balete stand-in sits on the hero balete's tile, so nothing is rebuilt later.
