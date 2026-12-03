---
type: story
blocked_by: [release-1/040-story-run/010-spike-orca-worktree, release-1/020-work-core/020-frontier]
built: 2a4d26128999caf58cd45ca2375441b7040b6016
verified: 2a4d26128999caf58cd45ca2375441b7040b6016 rqm-migration
---
# Lauf einer Story anlegen

## Goal
`oxo run start <story>` legt in Orca einen eigenen Worktree, einen Run und die Tasks der Pipeline mit Briefs an.

## Context
Changes: `src/logic/runner.contract/index.ts`, `src/logic/runner.orca/index.ts`, `src/logic/runner.orca/runner.test.ts`, `src/logic/pipeline/index.ts`, `src/logic/pipeline/plan.test.ts`, `src/host/cli/main.ts`, `src/host/cli/run.ts`, `test/fake-orca/`, `docs/cli-json.md`

- ADR-0012: Die Steps werden Tasks mit `deps`. Der Plan muss stehen, bevor der Coordinator zum
  ersten Mal `task-list` ruft (`docs/orca-facts.md`, „Coordinator runs“); den Coordinator
  startet `040-coordinator-launch`.
- `docs/domain-model.md` („Runs“): Jeder Task-Titel beginnt mit der ID der Story.
- Aufrufe und Antworten von `run-create`, `task-create` und `--from` stehen in
  `docs/orca-facts.md`; Worktree nach `010-spike-orca-worktree`.
- Der Brief nennt die Story, ihre `refs` (über den Document Store), `principles` und `verify`,
  in der Sprache aus `language`.
- Orcas CLI: im Terminal der Shim `orca`, im Plugin-Worker `orca-ide` neben `process.execPath`
  (`docs/orca-facts.md`, „Plugin worker“). `runner.orca` nimmt den Pfad als Einstellung.
- Seitenreferenz `pipeline` auf `runner.contract` ist erlaubt (ADR-0008).
- Testnaht: ein Fake-Binary unter `test/fake-orca/`, das Aufrufe aufzeichnet und gemessene
  Antworten liefert.

## Acceptance criteria
- [x] Für eine Story in der Frontier ruft `run start` gegen das Fake Worktree, `run-create` und je Step `task-create` mit den `deps` der Pipeline
- [x] Jeder Task-Titel beginnt mit der ID der Story
- [x] Jeder Brief enthält Story, Inhalte ihrer `refs`, `principles` und `verify`
- [x] Für eine Story außerhalb der Frontier endet `run start` mit Exit 1 und nennt den Grund
- [x] `run start --json` antwortet mit `runId` und den Task-IDs nach `docs/cli-json.md`
- [x] Antwortet Orca mit einem Fehler, nennt `run start` dessen `error.code`
- [x] `npm run verify` läuft grün

## Addendum
- The sender identity of `run-create` and `task-create` is a plain terminal in the run's
  worktree (`orca terminal create`): `--from` needs a handle before the coordinator exists.
  How `040-coordinator-launch` binds its coordinator to the run (`orca orchestration run-use`)
  is unmeasured.
- `run-create` needs `--objective`; `docs/orca-facts.md` does not name it. The objective is
  `<id>: <title>`.
- The brief goes to `task-create` through `--spec-file -` on stdin, since a brief with its refs
  can outgrow the length limit of one argument. The `task-create` answer is assumed in the
  `{"ok":true,"result":{...}}` envelope like `run-create`; `docs/orca-facts.md` shows only the
  inner object.
- Tests live under `test/` (AGENTS.md), not at the paths in `Changes:`:
  `test/logic/run-start.test.ts`, `test/logic/runner-orca.test.ts`, `test/cli/run.test.ts`.
