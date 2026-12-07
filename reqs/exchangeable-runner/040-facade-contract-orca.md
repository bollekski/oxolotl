---
type: story
blocked_by: [exchangeable-runner/010-spike-facts, exchangeable-runner/030-agent-catalog]
review: required
built: 7a9b0ec8c46962b4ef49b6223a3a2264cd738c3a
changes: 154e3e7fea5ef81dce2b3beb0be94dc04179f50a review-codex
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
  - evidence: The built CLI lists ready, dispatch, wait, complete, fail and ask in oxo --help. docs/cli-json.md documents their schema version 1 responses and exit codes 0, 1 and 2.
- [ ] Against a fake Orca CLI, each command sends the orchestration call measured in `docs/orca-facts.md` and maps its answer; a refusal exits 1 with Orca's code in the message
  - unmet: The fake-Orca tests cover all six calls, response mappings and propagation of refusal codes. docs/orca-facts.md still marks the facade-specific receipts for worker-start, consuming check, ask and send with --body-file - as unmeasured on a real run.
- [x] `oxo run advance` works without `--from` in an Orca terminal and exits 1 with a message naming the missing runner session outside one
  - evidence: test/cli/run.test.ts covers fix round creation without --from using a fake Orca CLI and session. The built CLI run without ORCA_TERMINAL_HANDLE exited 1 and named the missing runner session.
- [x] No contract under `src/logic/` names a terminal handle or a shell variable of a runner
  - evidence: The architecture gate scans all contracts under src/logic/ for terminal handles and runner shell variables. Direct search also found no such names or runner environment variables in the contracts.
