---
type: bug
review: required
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
- [ ] Adding or moving a record to an id with a name that starts with `-`, at any level, is refused, and the message names the rule
- [ ] A file in the work store whose name starts with `-` is a finding of `oxo check` and cannot start a run
- [ ] `npm run verify` passes
