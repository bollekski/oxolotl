---
type: story
refs: [docs/orca-facts.md]
review: required
built: acb9bd50787452190756e72932ca009cfc7c922b
---
# Run report shows cache reads and cache writes separately

## Goal
The operator can recompute the cost of a step from its run report: cache reads and cache writes have different prices, so the report states them as two values.

## Context
Today `TaskExecution` (`src/logic/runner.contract/index.ts`) carries one `cacheTokens` value, the sum of reads and writes, and the end report (`src/logic/pipeline/end-report.ts`) shows it as `Cache`. Both agent session records already name reads and writes apart (`docs/orca-facts.md`, task usage). Not measured: whether codex counts cache writes inside its input tokens, as it does for cache reads; measure it and record the fact, so that input means uncached input for every agent.

The statistics of `project-stats` compute cost from these values (decided with the user on 2026-12-15). Reports written until then keep only the sum.

## Acceptance criteria
- [x] Each task line of an end report shows cache read tokens and cache write tokens as two values, each with its unit
  - evidence: test/logic/run-defer.test.ts checks Cache read: 8 tokens and Cache write: 0 tokens on the same task line.
- [x] A value the agent does not report shows "not available" with the reason, and the other one still shows
  - evidence: test/logic/runner-orca.test.ts covers either counter missing. test/logic/run-defer.test.ts checks the reason alongside 7 read tokens.
- [x] Input tokens contain neither cache reads nor cache writes, and `docs/orca-facts.md` records the measurement for codex cache writes with version and date
  - evidence: docs/orca-facts.md, Task usage (2026-12-15). All 3,129 snapshots had zero writes. As agreed, positive or missing writes make Codex input unavailable. runner-orca.test.ts and runner-herdr.test.ts cover the input calculations.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 with 1,798 tests passing in 140 files.
