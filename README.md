# Holophrasis — feasibility pilot (round 1)

PCIbex (PennController 2.0) memory experiment for jabberwocky sentences. Participants study short sentences of made-up words (*Blickly wugs piv daxes.*), three self-paced presentations each, then judge whether two words appeared in the same sentence after a prime word. Recruited via Prolific (study URL ends with `?id={{%PROLIFIC_PID%}}`).

Round 1 checks feasibility only: unprimed associative recognition, the related- vs unrelated-prime advantage on intact pairs, and list length (8 vs 12 sentences per block). 4 blocks, 80 test trials, ≈ 21 min.

Materials and design are generated in the project repo, **mattwagers/holophrasis** (`materials/`); this repo is the deployable Ibex farm tree, synced to PCIbex Farm via git. Do not edit the CSVs here by hand — regenerate them there.

## Layout (standard Ibex farm tree)
- `data_includes/main.js` — experiment script (sequence, trial templates)
- `chunk_includes/`
  - `study.csv` — study sentences: one row per presentation (3 passes per sentence, self-paced); `Group` = list (1–24)
  - `test.csv` — test trials (prime, word pair, condition, correct key); `Group` = list (1–24)
  - `practice_study.csv`, `practice_test.csv` — practice with real English words
  - `feedback.html` — end-of-study feedback questions
- `js_includes/`, `css_includes/` — Ibex/PennController controllers and styles

## Before launch
- Insert IRB consent text (`consent` trial in `main.js`) and the Prolific completion code (`PROLIFIC_COMPLETION_URL`).
- Preview on the Farm: self-paced study (SPACE / 8 s), practice feedback, 5-s response deadline, on-screen key reminder, end-screen link; check that one Group is used consistently across `study.csv` and `test.csv`.
