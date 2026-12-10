# Smear Detective / นักสืบสเมียร์

A short browser game about reading a peripheral blood smear, in English and Thai.
Each slide has four microscope fields. Find the reading zone, mark it, then file
the call that matches the morphology. The feathered edge fakes spherocytes and
the thick area fakes rouleaux, so calls read from those fields are rejected.

- 6 slides per run, a move budget per slide
- 14 RBC and WBC findings (schistocytes, spherocytes, target cells, sickle cells,
  teardrops, microcytes, basophilic stippling, Howell-Jolly bodies, bite cells,
  rouleaux, blasts with Auer rods, hypersegmented neutrophils, reactive
  lymphocytes, smudge cells)

## Play

Open `game/index.html` through any static web server, for example:

```bash
cd games/smear-detective/game && python3 -m http.server 8000
```

Then visit `http://localhost:8000/` (English) or `http://localhost:8000/?lang=th` (Thai).

Built with [Game-Anything](https://github.com/HKUDS/Game-Anything) (MIT, see `LICENSE`).
`design/rulebook.md` lists the rules and sources. This is an educational
simulation, not a diagnostic tool.
