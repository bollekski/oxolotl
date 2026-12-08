# Run report of exchangeable-runner/050-briefs-speak-oxo

<!-- end-report:start -->
## End report

Coordinator and worker briefs name only oxo commands

- Run: run_d852fe110113
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_436f2151412d exchangeable-runner/050-briefs-speak-oxo claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 118 tokens | Output: 41529 tokens | Cache: 8142851 tokens | Cost: 3.9726288 USD | Duration: 861043 ms | User messages: 0
- task_6e84b9f44ce8 exchangeable-runner/050-briefs-speak-oxo review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 83783 tokens | Output: 8861 tokens | Cache: 2564224 tokens | Cost: not available (agent did not report costs) | Duration: 389881 ms | User messages: 0
<!-- end-report:end -->
