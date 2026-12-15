---
type: story
refs: [docs/orca-facts.md]
review: required
built: acb9bd50787452190756e72932ca009cfc7c922b
verified: f9fecebfa19d4cdf81963a81111c5b9627b37daa review
---
# Run report shows cache reads and cache writes separately

## Goal
The operator can recompute the cost of a step from its run report: cache reads and cache writes have different prices, so the report states them as two values.

## Context
Today `TaskExecution` (`src/logic/runner.contract/index.ts`) carries one `cacheTokens` value, the sum of reads and writes, and the end report (`src/logic/pipeline/end-report.ts`) shows it as `Cache`. Both agent session records already name reads and writes apart (`docs/orca-facts.md`, task usage). Not measured: whether codex counts cache writes inside its input tokens, as it does for cache reads; measure it and record the fact, so that input means uncached input for every agent.

The statistics of `project-stats` compute cost from these values (decided with the user on 2026-12-15). Reports written until then keep only the sum.

## Acceptance criteria
- [x] Each task line of an end report shows cache read tokens and cache write tokens as two values, each with its unit
  - evidence: test/logic/run-defer.test.ts: a measured task line reads Cache read: 8 tokens | Cache write: 0 tokens; the line of a task no worker started names both values as not available with the reason.
- [x] A value the agent does not report shows "not available" with the reason, and the other one still shows
  - evidence: test/logic/run-defer.test.ts: Cache read: 7 tokens | Cache write: not available (agent did not report cache write tokens). test/logic/runner-orca.test.ts: a codex session without either counter still reports the other.
- [x] Input tokens contain neither cache reads nor cache writes, and `docs/orca-facts.md` records the measurement for codex cache writes with version and date
  - evidence: docs/orca-facts.md, Task usage: 3,129 codex snapshots (0.174.0 to 0.177.4, Orca 1.4.309, 2026-12-15) all had zero cache writes; the review found no positive value in any local codex session either. Input is input minus reads at zero writes and not available with the reason at positive or missing writes, so it never contains cache tokens. runner-orca.test.ts and runner-herdr.test.ts check the calculation.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code exited 0: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1799 tests pass.
