---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Todos und Schulden im Baum

## Goal
`status` zeigt Todos und Schulden, fällige Todos stehen in der Frontier, und `check` prüft die Pflichtfelder einer Schuld.

## Context
Changes: `src/logic/work.contract/index.ts`, `src/logic/work/index.ts`, `src/logic/work/check.ts`, `src/data/work-store.markdown/index.ts`, `docs/cli-json.md`, `test/cli/status.test.ts`, `test/cli/check.test.ts`, `test/fixtures/basic/`

- Entscheidung des Nutzers: beide lesen und zeigen; Debt-Trigger kommen später.
- `docs/domain-model.md`: Todo mit `source`, `created`, `due`, `when`, `done` unter
  `todos/`. Schuld als eigener Record unter `debt/` mit `area`, `trigger` (Pflicht), `paths`
  (Pflicht bei `read`), `refs`, `size`, `state`; nie in der Frontier.
- Frontier (Spec): ein offenes Todo ohne `due` oder mit erreichtem `due`.

## Acceptance criteria
- [x] `status --json` nennt Todos mit `due` und `done` und offene Schulden mit `size`, `state` und `trigger`
- [x] `next` nennt ein offenes Todo ohne `due` oder mit erreichtem `due`, keins mit künftigem `due` und nie eine Schuld
- [x] `check` meldet eine Schuld ohne `trigger` und eine mit `read` ohne `paths` als Fehler
- [x] `docs/cli-json.md` beschreibt die neuen Felder
- [x] `npm run verify` läuft grün
