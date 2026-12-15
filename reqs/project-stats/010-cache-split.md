---
type: story
refs: [docs/orca-facts.md]
review: required
---
# Run report shows cache reads and cache writes separately

## Goal
The operator can recompute the cost of a step from its run report: cache reads and cache writes have different prices, so the report states them as two values.

## Context
Today `TaskExecution` (`src/logic/runner.contract/index.ts`) carries one `cacheTokens` value, the sum of reads and writes, and the end report (`src/logic/pipeline/end-report.ts`) shows it as `Cache`. Both agent session records already name reads and writes apart (`docs/orca-facts.md`, task usage). Not measured: whether codex counts cache writes inside its input tokens, as it does for cache reads; measure it and record the fact, so that input means uncached input for every agent.

The statistics of `project-stats` compute cost from these values (decided with the user on 2026-12-15). Reports written until then keep only the sum.

## Acceptance criteria
- [ ] Each task line of an end report shows cache read tokens and cache write tokens as two values, each with its unit
- [ ] A value the agent does not report shows "not available" with the reason, and the other one still shows
- [ ] Input tokens contain neither cache reads nor cache writes, and `docs/orca-facts.md` records the measurement for codex cache writes with version and date
- [ ] `npm run verify` passes
