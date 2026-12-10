# Smear Detective

A hematology technologist reads six seeded blood smears. Each slide has four fields: one reading zone and three artifact areas (thick area or feathered edge). The action mask exposes one idle action, unopened fields, marking an opened field as the reading zone, the three calls once a reading zone is marked, and advancing past the report.

`observe` reports the slide number, score, target, moves left, opened flags, the zone of each opened field (0 reading, 1 thick, 2 feathered edge, −1 unopened), the finding each opened field appears to show (an index into the 14 findings; artifact zones show the artifact they fake), the three call options as finding indices, and the rejected fields and calls. Unopened fields and future slides stay private.

Reward: +1 for a reported slide, −0.25 for a rejected mark or call, −1 when the shift ends lost. The verifier counts reported, missed and total slides and artifact strikes. Three tiers tighten the move budget and the required number of slides.

Run `npx ga env games/smear-detective` for a JSON Lines session and `npx ga arena games/smear-detective --split heldout --n 8` to compare the informed and random baselines.
