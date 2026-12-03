---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Blockaden, Disposition und Frontier

## Goal
`oxo next` nennt, was jetzt bearbeitet werden kann, und `status` zeigt, was blockiert ist und warum.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/index.ts`, `src/logic/work/frontier.test.ts`, `src/host/cli/main.ts`, `src/host/cli/next.ts`, `docs/cli-json.md`, `test/cli/next.test.ts`, `test/fixtures/basic/`

- `docs/domain-model.md`: blocked aus `blocked_by` des Items und seiner Vorfahren; ein Ziel
  blockiert, bis es `verified` oder `wontfix` ist. disposition erbt vom nächsten Vorfahren, der
  eine trägt. Eine `wontfix`-Unit zählt weder zu progress noch zu Blockaden. maturity: `cut` mit
  Kindern, sonst `raw` (`specified` erst mit Freigaben).
- Frontier (Spec, eigene Entscheidung): offene Story und offener Bug, nicht blockiert,
  disposition weder `needs-triage` noch `needs-info` noch `wontfix`, auch geerbt. Todos kommen
  in `060-todos-and-debts` dazu.
- Ein neues Feld in `status --json` hält `schemaVersion` (ADR-0009).

## Acceptance criteria
- [x] `status --json` nennt je Item `blocked` mit den IDs der Blocker, auch geerbt von einem Vorfahren
- [x] Ein Blocker mit `verified` oder `wontfix` blockiert nicht mehr
- [x] disposition erscheint geerbt vom nächsten Vorfahren
- [x] Epic und Feature zeigen maturity `raw` oder `cut`
- [x] `next --json` nennt genau die offenen, nicht blockierten Units ohne `needs-triage`, `needs-info` und `wontfix`
- [x] `docs/cli-json.md` beschreibt `next` und die neuen Felder
- [x] `npm run verify` läuft grün

## Addendum

- Tests liegen nach `CLAUDE.md` unter `test/`: `test/logic/work.test.ts` statt `src/logic/work/frontier.test.ts`.
- „Offen" heißt delivery `open`. Eine `unmet`-Unit steht nicht in der Frontier.
- Ein Epic oder Feature als Ziel gilt als verified, wenn jede Unit darunter verified oder `wontfix` ist; ohne Units blockiert es. Ein unbekanntes Ziel blockiert weiter, `check` meldet es.
- Ein `wontfix`-Item hat `blocked` leer.
- Review: maturity ist `cut` erst mit einer Story oder einem Feature darunter, wie `docs/domain-model.md` sagt; Bugs allein lassen den Container `raw`.
- `biome.json` schließt `test/cli/__snapshots__/` aus: Biome formatierte die JSON-Snapshots anders als die CLI sie schreibt.
