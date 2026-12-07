---
type: story
blocked_by: [exchangeable-runner/010-spike-facts, exchangeable-runner/030-agent-catalog]
review: required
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
- [ ] Each new `oxo run` command is in `oxo --help` and `docs/cli-json.md` with its JSON answer and exit codes
- [ ] Against a fake Orca CLI, each command sends the orchestration call measured in `docs/orca-facts.md` and maps its answer; a refusal exits 1 with Orca's code in the message
- [ ] `oxo run advance` works without `--from` in an Orca terminal and exits 1 with a message naming the missing runner session outside one
- [ ] No contract under `src/logic/` names a terminal handle or a shell variable of a runner
