---
type: bug
review: required
built: ca98eff8d4bafcda28cb2c7c9ba100ea7ce4707f
verified: 343b713f2205524aeba5a0fce4a444e114f607e7 review
---
# # An id that starts with a dash reaches the runner's command line as an option

## Goal
No work item or debt can carry an id whose name starts with `-`, so an id is never read as an
option of a command.

## Context
Finding of the security audit before release 1, confirmed in the code on 2026-12-15: `segment` in
`src/data/work-store.markdown/place.ts` refuses a leading dot and accepts a leading dash. The
runner passes ids on as argument values (`src/logic/runner.orca/index.ts`).

## Acceptance criteria
- [x] Adding or moving a record to an id with a name that starts with `-`, at any level, is refused, and the message names the rule
  - evidence: test/cli/add.test.ts refuses -login, test/logic/work-relocate.test.ts refuses -e/f and debt/-d; by hand, move to -s and add bug -x exit 1 with 'Give each name without a leading dash'.
- [x] A file in the work store whose name starts with `-` is a finding of `oxo check` and cannot start a run
  - evidence: test/cli/check.test.ts reports invalid-record for -login, -login/child, debt/-slow and todos/-later; test/logic/run-start.test.ts refuses -ready without a runner call; by hand, run start refuses bugs/-b and todos/-t.
- [x] `npm run verify` passes
  - evidence: npm run verify exits 0 in the review: 1792 tests in 140 files pass.
