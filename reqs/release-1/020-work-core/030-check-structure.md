---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# check prüft die Struktur

## Goal
`oxo check` nennt jeden Strukturfehler des Baums mit Datei und Ursache und endet bei einem Fehler mit Exit 1.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/check.ts`, `src/logic/work/check.test.ts`, `src/host/cli/main.ts`, `src/host/cli/check.ts`, `docs/cli-json.md`, `test/cli/check.test.ts`, `test/fixtures/broken/`

Befunde nach Spec, eigene Entscheidung: Fehler bei unbekanntem Ziel in `blocked_by`, Zyklus über
`blocked_by`, Häkchen ohne `verified` (nur der Verifier hakt ab, Domain Model „Only the verifier
ticks“), unbekanntem Zeilenpräfix unter einem Kriterium (bekannt: `evidence`, `unmet`, `n/a`,
`overruled`); Warnung bei mehr als zehn Kriterien. Die Prüfung der `refs` folgt in
`040-check-refs`, die der Pipelines im Feature `release-1/040-story-run`.

## Acceptance criteria
- [x] Je Befund nennt `check` Datei, Art (Fehler oder Warnung) und Ursache
- [x] Unbekanntes Ziel in `blocked_by` und ein Zyklus sind Fehler
- [x] Ein Häkchen ohne `verified` ist ein Fehler
- [x] Ein unbekanntes Zeilenpräfix unter einem Kriterium ist ein Fehler
- [x] Mehr als zehn Kriterien sind eine Warnung
- [x] Exit 1 bei mindestens einem Fehler, sonst 0, auch mit Warnungen
- [x] `check --json` trägt `schemaVersion` und ist in `docs/cli-json.md` beschrieben
- [x] `npm run verify` läuft grün
