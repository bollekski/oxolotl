---
type: story
blocked_by: [release-1/060-work-interface/010-runs-through-oxo, release-1/060-work-interface/020-create-through-oxo, release-1/060-work-interface/030-edit-through-oxo]
review: required
built: 79645ede6b263d513215c09ed8092398c59aab74
verified: fd4dc8ae57961dae544cba4694b0b3b5a691fc30 verifier
---
# Vertrag des Work Store ohne Dateien

## Goal
Außerhalb des Markdown-Adapters kennt kein Teil von oxolotl eine Datei des Work Store: `agent-focus` erkennt den Eintrag an seiner ID, und der Plugin-Worker erfährt Änderungen vom Backend.

## Context
Changes: `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/logic/work/check.ts`, `src/logic/work/content.ts`, `src/logic/agent-focus/mention.ts`, `src/logic/pipeline/plan.ts`, `src/host/plugin-worker/watch.ts`, `src/host/plugin-worker/main.ts`, `src/host/plugin-ui/map/node.ts`, `docs/cli-json.md`, `test/architecture/`, `test/logic/`.

`StoredFacts` trägt `file`; Leser sind unter anderem `check`, `agent-focus` („A file of the work store counts before an id“), die Pipeline, die Karte und der Plugin-Worker, der den Ordner mit `fs.watch` beobachtet. Nach 010 bis 030 lesen und schreiben Agenten nur über `oxo`, also nennen ihre Tool-Aufrufe IDs statt Dateien. Vorschlag aus der Spec: Ein Befund von `check` nennt die Stelle im Backend, lokal die Datei; eine Änderung am JSON-Contract hebt `schemaVersion`.

Passt in eine Session: ein Feld aus dem Vertrag nehmen, seine Leser umstellen und den Wächter in den Adapter ziehen; die Leser sind bekannt.

## Acceptance criteria
- [x] Ein Architekturtest schlägt fehl, wenn Code außerhalb von `src/data/work-store.markdown/` einen Dateipfad eines Eintrags oder einer Schuld liest.
  - evidence: test/architecture/record-files.ts rejects file members of the record contracts and every read of `location` outside src/data/work-store.markdown/ and the files that only show or open it; the pipeline commits by id through Work.uncommitted and Work.commit (src/logic/pipeline/committed.ts, start.ts); verifier mutation adding `item.location` to src/logic/pipeline/committed.ts made the test fail at 79645ed
- [x] Ruft ein Agent `oxo show <id>` oder einen Schreibbefehl mit einer ID auf, zeigt die Karte ihn an diesem Eintrag.
  - evidence: src/logic/agent-focus/mention.ts matches only whole ids; test/logic/agent-focus.test.ts "is the one oxo shows or writes by its id" (oxo show, oxo criterion, oxo edit) passes at 79645ed
- [x] Ändert sich ein Eintrag im lokalen Work Store, aktualisiert sich die Karte wie heute; die Meldung kommt über den Vertrag des Work Store.
  - evidence: WorkStore.watch in src/data/work-store.contract/index.ts, served by src/data/work-store.markdown/watch.ts; src/host/plugin-worker/main.ts:203 binds it, watch.ts keeps fs.watch only for settings; test/data/work-store.test.ts "location and watch" and test/plugin-worker/watch.test.ts (saved story, new and deleted file, branch switch, missing store) pass at 79645ed
- [x] `oxo check --json` nennt bei jedem Befund weiterhin, wo der Nutzer ihn behebt; `docs/cli-json.md` beschreibt das Feld.
  - evidence: docs/cli-json.md describes `findings[].location` with schemaVersion 2; verifier rerun of check --json in a git copy of reqs/ printed schemaVersion 2 with `location` on every finding; test/cli/check.test.ts and snapshot check.broken.json pass
- [x] `npm run verify` läuft grün.
  - evidence: npm run verify at 79645ed: tsc and biome clean, 68 files, 878 tests passed
