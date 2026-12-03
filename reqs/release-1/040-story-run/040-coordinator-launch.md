---
type: story
blocked_by: [release-1/040-story-run/030-run-start]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Coordinator des Laufs starten

## Goal
`run start` startet den Coordinator der Pipeline im Worktree des Laufs mit einem Brief, der nach jedem verify `run advance` ruft und am Limit den Nutzer fragt.

## Context
Changes: `src/logic/runner.contract/index.ts`, `src/logic/runner.orca/index.ts`, `src/logic/runner.orca/runner.test.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline/coordinator-brief.ts`, `src/logic/pipeline/plan.test.ts`, `test/fake-orca/`

- `orca agent launch` mit `--agent`, `--model`, `--effort`, `--prompt`, `--json` antwortet
  `result.outcome.handle`; der Prompt kommt wörtlich an (`docs/orca-facts.md`, „Launching
  agents“). Agent, Modell und Effort aus der Rolle `coordinator`.
- ADR-0012: Der Brief verlangt nach jedem verify
  `oxo run advance <story> --from <handle> --json`; der Befehl kommt aus `cliName`.
- Spec, eigene Entscheidung: Orcas `ask` läuft vom Worker zum Coordinator; am Limit fragt der
  Coordinator den Nutzer in seinem eigenen Tab: Stopp oder Vertagen. Vertagen ruft
  `oxo run defer <story>` (`060-run-defer`).
- Ein Ordner, dem claude nicht vertraut, hält den Agenten am Trust-Prompt
  (`docs/orca-facts.md`).

## Acceptance criteria
- [x] Nach dem Anlegen der Tasks startet `run start` gegen das Fake genau einen Coordinator mit Agent, Modell und Effort der Rolle `coordinator`
- [x] Der Brief nennt Run, Story, den Aufruf von `run advance` nach jedem verify und die Frage am Limit mit `run defer`
- [x] `run start --json` nennt den Handle des Coordinators
- [x] `npm run verify` läuft grün
