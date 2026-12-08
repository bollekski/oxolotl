---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
built: 40813239a0e9e9384d59a386302b41432b2776af
verified: ad77ade micha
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
  - evidence: test/logic/run-start.test.ts verifies ready, dispatch, wait, answer and advance, the ready check after a finished build, and the absence of runner commands in the coordinator brief.
- [x] An `oxo run` command answers a worker's question; it is in `oxo --help` and `docs/cli-json.md`, and the coordinator brief names it
  - evidence: The source CLI --help, docs/cli-json.md run answer and the coordinator brief list oxo run answer. test/cli/run-tasks.test.ts and test/logic/runner-orca.test.ts verify forwarding the question ID and answer from the coordinator session.
- [x] Every worker brief ends with the `oxo run` command that finishes its task, and the question command
  - evidence: test/logic/run-start.test.ts checks the complete, fail and ask ending for build, verify and fix briefs. test/logic/runner-orca.test.ts verifies completion by the holding session, including a task beyond the first worker-list page.
- [x] A real run on Orca of one story with build and verify (default pipeline) reaches its end report; the evidence names the run id and the commands the coordinator called
  - evidence: Orca 1.4.297 run_2b7b66d85ebe for 010-greeting used the default build and verify pipeline. Orca task-list and handled worker_done messages confirm both tasks completed, and 404acc8:.oxolotl/runs/010-greeting.md records run advance: done. The coordinator called oxo run ready, run dispatch task_76baac5d82dd --model claude-haiku-5-5, run wait, run ready, run dispatch task_8896c563201e --model claude-haiku-5-5, run wait, and run advance 010-greeting --pipeline default --json --run run_2b7b66d85ebe.
- [x] Map badges and usage of that run show as before
  - evidence: The user watched the map after npm run deploy of 63ca25b and confirmed on 2026-12-08 that the badges are correct for the workers of run_d852fe110113 (not the finished run_2b7b66d85ebe). Usage of run_2b7b66d85ebe is recorded in its end report; map badge tests pass.
