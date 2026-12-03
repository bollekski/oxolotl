---
type: story
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Lauf vertagen mit Endbericht

## Goal
`oxo run defer <story>` beendet einen Lauf am Limit mit einem Endbericht im Lauf-Branch.

## Context
Changes: `src/logic/pipeline.contract/index.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline/defer.test.ts`, `src/host/cli/run.ts`, `docs/cli-json.md`, `test/cli/run.test.ts`

- Entscheidung des Nutzers: Vertagen schreibt `.oxolotl/runs/<story>.md` in den Lauf-Branch
  mit offenen Kriterien, `unmet`-Zeilen, Runden und Task-IDs. Der Ordner kommt aus `configDir`
  (`docs/components.md`, „Product name“); eine Story-ID mit `/` ergibt Unterordner.
- Stopp braucht keinen Befehl: der Coordinator beendet den Lauf, die Story bleibt `unmet`.
- Wo eine Datei geschrieben wird, entscheidet Data, was hinein kommt, Logic.

## Acceptance criteria
- [x] `run defer` schreibt den Endbericht unter `.oxolotl/runs/<story>.md` im Worktree des Laufs und committet ihn auf dessen Branch
- [x] Der Bericht nennt jedes offene Kriterium mit seiner `unmet`-Zeile, die Zahl der Runden und die Task-IDs
- [x] Für eine Story, deren Lauf nicht am Limit steht, endet `run defer` mit Exit 1 und nennt den Grund
- [x] `npm run verify` läuft grün

## Addendum

- `run defer` takes `--pipeline <name>` like `run advance`: without it the command cannot know the
  limit. The coordinator's brief passes the run's pipeline.
- The report goes through a new Data component `run-reports.contract`/`run-reports.git`; Logic
  renders the content in `src/logic/pipeline/defer.ts`, `advance.ts` shares `runStateOf` with it.
- Tests live under `test/` (`test/logic/run-defer.test.ts`, `test/data/run-reports.test.ts`), not in
  `src/logic/pipeline/`: AGENTS.md keeps tests under `test/`.
- The command writes into the project around the working directory like `run advance`; nothing
  checks that it is the run's worktree. The coordinator calls it there.
