# Skeptic v4 note (QA)
TESTING.md updated for rulings-v4: new 3.7 table (O1-O6, D7), S1 20/25/30 FOV set, S2 expression set + two-character staging, S3 HoldRelease in the pass bar, v4 cut order, tone and feature playtest questions, "themes of loss" line, PRISM verdict line.
Highest risks: (1) O4 Almanac is in schema 1, so size cap and append-only must be decided before the first save fixture ships. (2) O1 "—:—" pill must not leak into sim time; hash test covers it. (3) D7 only holds if the tint-only jar measurably matters; CR-11 must prove it, else the jar is decoration.
(4) O6 on iOS: long-press callout and text selection can eat the hold; test on a real iPhone.
(5) O5 canvas capture needs preserveDrawingBuffer or render-then-read; HUD-free check is mandatory.
Not done: no code exists, so nothing here is run. S1-S4, D1 (licences) and D3 (testers) remain open.
