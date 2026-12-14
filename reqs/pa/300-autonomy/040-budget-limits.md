---
type: story
blocked_by: [pa/300-autonomy/030-mandate-starts]
---
# Soft limits stop further starts

## Goal
Work under a mandate stops starting once its budget is used up, never treats an unknown
measurement as zero, and another project cannot spend the garden budget.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Builds on `030-mandate-starts` (check before every task start, trigger record).
- Budget rules in `pa` (section "Budget limits"): soft only; counts only work under the mandate;
  per project; optional period with restart; usage counts in the period it arose in.
- Usage comes from the runner's `Measured` values per session; `unavailable` is unknown,
  never zero.

## Why it fits a session
One budget ledger over the trigger record and the runner's measurements, the check before each
task start, the warning and the period logic, with tests: about 6–8 files.

## Acceptance criteria
- [ ] Usage of tasks under the mandate counts against its limits; usage of runs the user started and of work in another project does not (tests, among them a competing project that cannot spend the garden budget)
- [ ] Once reported usage reaches a limit, no further task starts under the mandate; running tasks finish, and the overrun is reported to the user through the PA and in the project
- [ ] Before a start that the usage of similar steps so far makes likely to overrun, oxolotl warns the user through the PA
- [ ] A finished task without a measurement counts as unknown, never as zero, and blocks further starts under that limit until the measurement arrives or the user decides in the project (test)
- [ ] A limit lowered below the usage so far starts nothing further, and running tasks finish (test)
- [ ] With a period, counting restarts at the start of each period; a late measurement counts in the period its usage arose in (test)
- [ ] An exhausted limit still prevents starts after a restart of the host (test)
- [ ] `npm run verify` passes
