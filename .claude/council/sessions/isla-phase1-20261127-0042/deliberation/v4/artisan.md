# Artisan v4 note
- ART_DIRECTION.md edited (~+14 lines, long lines). Sections: §2 end (O1 pocket, O2, O3), §3.1 (corrected), §3.4 (D7 tint-only jar), §3.6 (D5), §3.7 (O5/O6), §5 (D4), §6 (C6 expressions).
- §3.1 corrected to ARCHITECTURE §10/§12: R8 region-map sampled by world XZ (no per-instance attribute), fx texture same size, bloom mask 8x8. Fixed a wrong size: 1 byte/texel, hub 1.7 KB each, not 6.9 KB.
- §3.4 fixed: ARCHITECTURE says one pooled emitter, newest wins, others tint-only; I had "emitter range".
- Mismatch left for Architect: ARCH §10 says release tween ~2 s; ART §3.3 Exhale is 4 s (post-0.3). Reconcile: 0.3 Repair uses ~2 s.
- D4: top-row tile ratio 20/22/25/30 deg = 0.61/0.57/0.52/0.43 at pitch 40; rule: widest FOV with 0 mis-picks in 200 taps.
- Needs Advocate: tap-to-confirm alternative to hold-to-let-go. Needs World Designer: pocket depth 3-4 tiles, vane clue 2 consistency.
- Needs Audio/Architect: footprint decal is 1 InstancedMesh in props bucket; pocket uses ~40 pool particles.
