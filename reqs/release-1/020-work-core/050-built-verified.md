---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Builder und Verifier setzen ihre Fakten

## Goal
Builder und Verifier setzen `built` und `verified` über die CLI, ohne dass sonst etwas an der Datei sich ändert.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/index.ts`, `src/data/work-store.contract/index.ts`, `src/data/work-store.markdown/index.ts`, `src/host/cli/main.ts`, `src/host/cli/mark.ts`, `docs/cli-json.md`, `test/cli/mark.test.ts`

Entscheidung des Nutzers: `oxo built <id>` und `oxo verified <id> --by <verifier>`
setzen die Fakten; Häkchen und Zeilen darunter schreibt der Verifier selbst. Ohne `--sha` gilt
der Commit von `HEAD` (Spec, eigene Entscheidung). Form: `built: <sha>`,
`verified: <sha> <verifier>` (`docs/domain-model.md`). Nur Story und Bug tragen die Fakten.

## Acceptance criteria
- [x] `built <id>` schreibt `built: <sha von HEAD>`, mit `--sha` den genannten
- [x] `verified <id> --by <v>` schreibt `verified: <sha> <v>`
- [x] Unbekannte Schlüssel, ihre Reihenfolge und der Body bleiben byte-gleich
- [x] Auf Epic, Feature oder einer unbekannten ID endet der Befehl mit Exit 1 und nennt den Grund
- [x] Beide Befehle antworten mit `--json` nach `docs/cli-json.md`
- [x] `npm run verify` läuft grün
