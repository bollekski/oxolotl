---
type: story
blocked_by: [exchangeable-runner/010-spike-facts, exchangeable-runner/030-agent-catalog]
review: required
built: 7a9b0ec8c46962b4ef49b6223a3a2264cd738c3a
---
# oxo run commands for the task graph, forwarded to Orca

## Goal
Coordinator and workers can work a run's task graph through `oxo` alone; on Orca every command
forwards to Orca's orchestration.

## Context
- Measured answers: story 010. The commands extend `oxo run` (no second CLI): list ready tasks,
  start a task's worker with its settings, wait for the next worker event of the run, finish a
  task as completed or failed with a result, ask the coordinator. Names and JSON: `docs/cli-json.md`.
- The command reads its own session's handle from the runner's environment, so `--from` goes
  from `run advance`; `Runner.ownHandleInShell` goes.
- The Runner contract gets the task-level operations; `runner.orca` maps them to
  `orca orchestration`.
- Design: deliberately without design (CLI only).

## Acceptance criteria
- [x] Each new `oxo run` command is in `oxo --help` and `docs/cli-json.md` with its JSON answer and exit codes
  - evidence: oxo --help lists run ready, dispatch, wait, complete, fail and ask (test/cli/run-tasks.test.ts 'are listed in oxo --help'); docs/cli-json.md 'Task commands of a run' gives each JSON answer and the exit codes 0/1/2
- [x] Against a fake Orca CLI, each command sends the orchestration call measured in `docs/orca-facts.md` and maps its answer; a refusal exits 1 with Orca's code in the message
  - evidence: test/logic/runner-orca.test.ts 'task commands of a run' checks each call against test/fake-orca (task-list, worker-start, check --wait --types, send worker_done --body-file -, ask) and the mapped answers; refusals throw with Orca's code; test/cli/run-tasks.test.ts 'exit 1 with Orca's code when Orca refuses'. The calls and answers beyond story 010 are read in Orca 1.4.292 help and code, recorded in docs/orca-facts.md as not measured
- [x] `oxo run advance` works without `--from` in an Orca terminal and exits 1 with a message naming the missing runner session outside one
  - evidence: test/cli/run.test.ts: advance without --from in terminal term_9 adds the fix round from it; 'exits 1 naming the missing runner session outside an Orca terminal and adds no task'
- [x] No contract under `src/logic/` names a terminal handle or a shell variable of a runner
  - evidence: test/architecture/neutrality.test.ts 'no contract under src/logic/ names a terminal handle or a shell variable of a runner'; Runner.ownHandleInShell and the from parameters are gone
