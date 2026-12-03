---
type: story
review: required
built: ef591b1df98dbba4c6cc48f1fde5ea98d04e351d
verified: b971fe3faa82eefbffc89254d31781d6db221020 verifier
---
# oxo init richtet ein Projekt ein

## Goal
`oxo init` schreibt `oxolotl.json` mit Backend und Stufen und installiert die Skills von oxolotl ins Projekt, ohne Rückfrage, und ein Terminal-Nutzer findet den Weg in `docs/terminal.md`.

## Context
Changes: `src/host/cli/`, `src/data/project-settings.contract/`, `src/data/project-settings.json/`, ein Adapter für den Ort der Projekt-Skills je Agent, `docs/terminal.md`, `README.md`, `docs/components.md`, Tests unter `test/`

Design: bewusst ohne Entwurf, keine Oberfläche.

- Spec: Feature `release-1/080-setup`, Abschnitt „Anforderungen“. `--skillset` und `--map` kommen mit Story `020`.
- `"work": {"tracker": "github"}`, Remote `origin` und Anmeldung wie in `release-1/070-issue-tracker` („Entscheidungen beim Schnitt“). Die Story schreibt nur die Einstellung und prüft die Voraussetzungen; den Adapter baut 070.
- Die Pipeline nennt die Agenten (`.oxolotl/pipelines/*.json`, `roles`).

## Acceptance criteria
- [x] In einem Git-Projekt ohne `oxolotl.json` schreibt `oxo init` sie mit lokalem Backend und ohne Stufen, installiert die Skills von oxolotl für jeden Agenten der Pipeline, und `oxo status` läuft danach
  - evidence: Build ef591b1, global per npm installiert: oxo init in frischem Git-Projekt schreibt {"work":"reqs","stages":[]}, legt .claude/skills an (Ordner aus runner.orca über runner.contract), oxo status Exit 0.
- [x] `oxo init --tracker github --stages 1,2,5` schreibt beide Werte; ein folgendes `oxo init --stages none` ändert nur die Stufen
  - evidence: oxo init --tracker github --stages 1,2,5 schreibt work.tracker github und stages [1,2,5]; folgendes oxo init --stages none ergibt stages [] bei unverändertem Tracker.
- [x] `--tracker github` ohne GitHub-Remote `origin` oder ohne Anmeldung endet mit Exit 1, schreibt nichts und nennt den Schritt, etwa `gh auth login`
  - evidence: Ohne origin: Exit 1, Hinweis git remote add origin, nur .git im Projekt. Mit GitHub-origin und fehlschlagendem gh: Exit 1, Hinweis gh auth login, nichts geschrieben.
- [x] Ein ungültiger Wert, etwa `--stages 8`, endet mit Exit 2 und schreibt nichts
  - evidence: oxo init --stages 8 und --tracker gitlab: Exit 2 mit Usage-Hinweis, kein oxolotl.json geschrieben.
- [x] `docs/terminal.md` nennt Installation per npm, `oxo init` und die Arbeit mit Agent-CLI und `oxo` ohne Orca, das README verlinkt sie, und jeder Befehl darin läuft wie geschrieben
  - evidence: README.md:19 verlinkt docs/terminal.md. npm ci, npm run build, npm install --global --install-links . (temporäres Präfix), oxo init, oxo status, oxo next liefen wie geschrieben mit Exit 0.
- [x] `npm run verify` läuft grün
  - evidence: npm run verify auf ef591b1: Typprüfung und Biome grün, 929 Tests in 74 Dateien bestanden.
