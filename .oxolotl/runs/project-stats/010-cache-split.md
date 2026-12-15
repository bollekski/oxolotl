# Run report of project-stats/010-cache-split

<!-- end-report:start -->
## End report

Run report shows cache reads and cache writes separately

- Run: run_1078ac562792
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Each task line of an end report shows cache read tokens and cache write tokens as two values, each with its unit
  - evidence: test/logic/run-defer.test.ts: a measured task line reads Cache read: 8 tokens | Cache write: 0 tokens; the line of a task no worker started names both values as not available with the reason.
- [x] A value the agent does not report shows "not available" with the reason, and the other one still shows
  - evidence: test/logic/run-defer.test.ts: Cache read: 7 tokens | Cache write: not available (agent did not report cache write tokens). test/logic/runner-orca.test.ts: a codex session without either counter still reports the other.
- [x] Input tokens contain neither cache reads nor cache writes, and `docs/orca-facts.md` records the measurement for codex cache writes with version and date
  - evidence: docs/orca-facts.md, Task usage: 3,129 codex snapshots (0.174.0 to 0.177.4, Orca 1.4.309, 2026-12-15) all had zero cache writes; the review found no positive value in any local codex session either. Input is input minus reads at zero writes and not available with the reason at positive or missing writes, so it never contains cache tokens. runner-orca.test.ts and runner-herdr.test.ts check the calculation.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code exited 0: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1799 tests pass.

### Changed tests

- test/logic/run-defer.test.ts: changed, 2 lines removed, 23 added
- test/logic/runner-herdr.test.ts: changed, 3 lines removed, 6 added
- test/logic/runner-orca.test.ts: changed, 106 lines removed, 154 added

### Tasks

- task_f0e66d29081d project-stats/010-cache-split build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 46956 tokens | Output: 5238 tokens | Cache: 1448598 tokens | Cost: not available (agent did not report costs) | Duration: 3065487 ms | User messages: 3
- task_a9cce64de287 project-stats/010-cache-split review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 24 tokens | Output: 7883 tokens | Cache: 1041088 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 287427 ms | User messages: 0
<!-- end-report:end -->
