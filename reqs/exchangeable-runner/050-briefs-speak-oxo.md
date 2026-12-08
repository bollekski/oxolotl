---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
built: 40813239a0e9e9384d59a386302b41432b2776af
---
# Coordinator and worker briefs name only oxo commands

## Goal
A run on Orca works end to end while its coordinator and workers call only `oxo`, so the same
briefs work on every runner.

## Context
- `src/logic/pipeline/coordinator-brief.ts` and `brief.ts` write the briefs; today the
  coordinator relies on Orca's orchestration commands and inbox notices.
- Story 040 gives the commands; story 010 says whether a protocol section beats Orca's preamble.
- Story 040 left one command out: no `oxo run` command lets the coordinator answer a worker's
  question (on Orca `orchestration reply`). This story adds it.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [x] The coordinator brief tells how to list ready tasks, start them, wait and advance with the `oxo run` commands only; a test of the brief finds no runner command in it
  - evidence: src/logic/pipeline/coordinator-brief.ts lists, starts, waits and answers with oxo run ready, dispatch, wait, answer and advance; test/logic/run-start.test.ts 'tells the coordinator to work the tasks with the run commands and names no runner command' finds no vendor brand, orchestration, inbox or check in the brief.
- [x] An `oxo run` command answers a worker's question; it is in `oxo --help` and `docs/cli-json.md`, and the coordinator brief names it
  - evidence: oxo run answer <run> <question> <answer> replies through the runner (Runner.answerQuestion, on Orca orchestration reply); listed in oxo --help and docs/cli-json.md 'run answer', named in the coordinator brief; test/cli/run-tasks.test.ts and test/logic/runner-orca.test.ts cover it.
- [x] Every worker brief ends with the `oxo run` command that finishes its task, and the question command
  - evidence: taskBriefOf in src/logic/pipeline/brief.ts ends every build, verify and fix brief with oxo run complete (or run fail) and the Questions section with oxo run ask; run complete and fail find run and task by the worker's session. test/logic/run-start.test.ts 'ends the brief of a %s task with the run commands that finish the task and ask'.
- [x] A real run on Orca of one story with build and verify (default pipeline) reaches its end report; the evidence names the run id and the commands the coordinator called
  - evidence: Run run_2b7b66d85ebe on Orca 1.4.297 of story 010-greeting in a throwaway project, default pipeline (build, verify; haiku via --model) reached advance done and committed its end report (404acc8, .oxolotl/runs/010-greeting.md). The coordinator called only oxo run ready, run dispatch task_76baac5d82dd --model claude-haiku-5-5, run wait, run ready, run dispatch task_8896c563201e --model claude-haiku-5-5, run wait, run advance 010-greeting --pipeline default --json --run run_2b7b66d85ebe; both workers finished with oxo run complete.
- [ ] Map badges and usage of that run show as before
