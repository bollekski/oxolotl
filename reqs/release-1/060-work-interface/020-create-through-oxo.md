---
type: story
review: required
built: 76b6439ce690109c08e614adc3330f7efabe88f2
verified: 476511a87f23a5e3f938195038c333212a82f7d7 verifier
---
# Einträge über oxo anlegen

## Goal
Agenten legen Epics, Features, Stories, Bugs und Schulden mit `oxo` an statt als Datei, und die Ausgabe nennt die neue ID.

## Context
Changes: `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/data/work-store.markdown/place.ts`, `src/data/work-store.markdown/debt.ts`, `src/logic/work/index.ts`, `src/host/cli/main.ts`, `src/host/cli/help.ts`, `skills/oxolotl/SKILL.md`, `skills/shape/SKILL.md`, `docs/cli-json.md`, `test/cli/`, `test/data/`.

Heute legt nur `oxo todo add` einen Eintrag an: Titel in der ersten Zeile von stdin, Text danach. Alles andere schreiben Agenten nach dem Abschnitt „Layout“ des Skills `oxolotl` als Datei. Wo ein Typ liegen darf, prüft der Vertrag schon bei `move` (`RecordPlaceError`). Vorschlag aus der Spec: Titel und Text kommen wie bei `oxo todo add` über stdin.

Passt in eine Session: ein Befehl, eine Schreiboperation im Vertrag, die vorhandene Platzprüfung und zwei Skill-Abschnitte.

## Acceptance criteria
- [x] Ein Befehl von `oxo` legt einen Eintrag vom Typ epic, feature, story oder bug an, auf oberster Ebene oder unter einer genannten Eltern-ID, mit Titel, Text und den Fakten `blocked_by`, `refs` und `disposition`; die Ausgabe mit `--json` nennt die neue ID.
  - evidence: test/cli/add.test.ts adds epic, feature, story at top and below --parent with title, text, blocked_by, refs, disposition; --json names id (renderAddJson); verifier hand run on a copy of test/fixtures/basic: add story 010-alpha and add bug 099-top --json print the new id
- [x] Derselbe Befehl legt eine Schuld mit `trigger`, `paths`, `area`, `refs` und `size` an.
  - evidence: test/cli/add.test.ts "adds a debt with trigger, paths, area, refs and size" checks the written file; verifier hand run: add debt neu --trigger plan --area code --size S --refs nope.md writes area, trigger, refs, size, state: open
- [x] Ein Bug ohne Eltern-ID landet unter dem obersten `bugs/`, mit Eltern-ID unter deren `bugs/`.
  - evidence: test/cli/add.test.ts bug cases: no parent gives bugs/010-crash, parent gives <parent>/bugs/030-hang; verifier hand run: add bug 099-top lands in reqs/bugs/099-top.md
- [x] Eine Eltern-ID, die es nicht gibt, ein Typ, der dort nicht liegen darf, oder eine schon vergebene ID: Der Befehl schreibt nichts, endet mit Exit 1 und nennt Grund und nächsten Schritt.
  - evidence: test/cli/add.test.ts refuse cases (missing parent, story below story, bug below todo, taken id, …): exit 1, reason and next step on stderr, git status unchanged; verifier hand run: missing parent, story below a bug, feature below a story, taken story id, taken debt id each exit 1 with reason and next step, git status clean
- [x] Nach jedem Anlegen meldet `oxo check --json` keinen Befund zum neuen Eintrag.
  - evidence: test/cli/add.test.ts runs oxo check --json after every add and finds nothing for the new id; a body check would fault is removed again and exits 1; verifier hand run: oxo check --json reports no finding after the adds, a bug with 11 criteria below a story without bugs/ exits 1 and leaves no folder
- [x] Die Skills `oxolotl` und `shape` lassen Einträge mit diesem Befehl anlegen.
  - evidence: skills/oxolotl/SKILL.md Layout and Commands name oxo add; skills/shape/SKILL.md hands over with oxo add; test/skills/skill.test.ts passes
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify: typecheck and biome clean, 66 test files, 845 tests passed; rerun by verifier: 66 files, 845 tests passed
