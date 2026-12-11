# Run report of exchangeable-runner/120-orca-coordinator-idles

<!-- end-report:start -->
## End report

The coordinator of a run on Orca idles between worker news instead of showing as working

- Run: run_73c441b7fdff
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `docs/orca-facts.md` records, with Orca version and date, whether a coordinator woken by Orca's typed message still finds the message with `orchestration check`
  - evidence: docs/orca-facts.md, Coordinator runs: Orca 1.4.304, 2026-12-11, the typed notification leaves the message unread; the coordinator of run_6e008d5227d1 received msg_b02ef222e1f8 from its consuming check.
- [x] The coordinator brief takes its wait instruction from the runner through `runner.contract`; a test shows the Orca brief tells the coordinator to end its turn and the herdr brief to block in `oxo run wait`
  - evidence: Runner.coordinatorWait in src/logic/runner.contract/index.ts feeds coordinatorBrief from src/logic/pipeline/start.ts; test/logic/run-start.test.ts 'gives the $name coordinator its wait instruction' shows Orca ending its turn and herdr blocking in oxo run wait. npm run verify passes (1762 tests).
- [x] Neither brief names a runner command; a test checks both
  - evidence: The same it.each in test/logic/run-start.test.ts rejects vendor brands, hc, orchestration, inbox and check in both briefs.
- [x] A real run on Orca of one story with the default pipeline reaches its end report, and Orca shows its coordinator as idle while a worker works; the evidence names the run id
  - evidence: run_647903e68ed2 on Orca 1.4.304: task-list shows build task_88f299f0b359 and verify task_0f9422bf918c completed; docs/orca-facts.md records the coordinator done while the build worker was working at 14:58:59 CET and the end report with run advance: done.
- [x] ADR-0013 and the "Open" section of feature `exchangeable-runner` state how the coordinator waits on each runner
  - evidence: docs/adr/0013-run-facade.md and reqs/exchangeable-runner.md, Open, state that the Orca coordinator ends its turn and reads news with oxo run wait after the typed wake, and the herdr coordinator blocks in oxo run wait.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_0a461b5fddb0 exchangeable-runner/120-orca-coordinator-idles build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 110816 tokens | Output: 15978 tokens | Cache: 7474176 tokens | Cost: not available (agent did not report costs) | Duration: 951431 ms | User messages: 0
- task_385a7de1865d exchangeable-runner/120-orca-coordinator-idles review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 18 tokens | Output: 7116 tokens | Cache: 529738 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 395394 ms | User messages: 0
<!-- end-report:end -->
