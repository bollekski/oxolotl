---
type: story
refs: [ADR-0013, docs/orca-facts.md]
review: required
built: a5b9a8110f50ad8f15ad8d0478e9289b4356dbd4
verified: 49468a7dcba5fca20e84ebc226efa3b6bbb4e72f review
---
# The coordinator of a run on Orca idles between worker news instead of showing as working

## Goal
An Orca user sees a run's coordinator as idle while its workers work, as before the run facade:
the coordinator ends its turn, Orca wakes it with a worker's news, and it still calls only `oxo`.

## Context
- Today the coordinator brief (`src/logic/pipeline/coordinator-brief.ts`, `taskCommands`) tells
  every coordinator to block in `oxo run wait`. On Orca that is `orchestration check --wait` in
  `src/logic/runner.orca/index.ts` (`waitForWorkers`), a shell call of up to ten minutes, so
  Orca shows the coordinator as working for the whole run.
- Orca still wakes an agent coordinator on `worker_done` and `ask` by typing a message into its
  tab (`docs/orca-facts.md`, "Coordinator runs"); the brief tells it to ignore those messages.
- Decision (user, 2026-12-11): the wait instruction of the coordinator brief comes from the runner.
  On Orca the coordinator ends its turn and, once woken, reads the news with `oxo run wait --json`,
  which returns at once because the mail is there. On herdr it keeps blocking. `ready`,
  `dispatch`, `answer` and `advance` stay the same `oxo run` commands on every runner. Reasons:
  a coordinator only ever reads the brief of its own runner, and Orca keeps its own task graph,
  so the shared task graph of ADR-0013 is not involved.
- Open, to measure first: whether Orca's typed wake-up consumes the mailbox message, so that a
  following `orchestration check` no longer finds it. If it does, the Orca wait instruction reads
  the news differently, still through an `oxo run` command.
- ADR-0013 left open "whether Orca's [wake-up] stays"; this story settles it. Amend ADR-0013 and
  the "Open" section of feature `exchangeable-runner`.
- Design: deliberately without design (no visible change in oxolotl's views).

## Acceptance criteria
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
