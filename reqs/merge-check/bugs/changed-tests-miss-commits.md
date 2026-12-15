---
type: bug
review: required
---
# # The report on changed tests misses all but the last commit of a build

## Goal
The end report lists every existing test file the item's build changed or removed, however many
commits the build has.

## Context
`src/logic/pipeline/changed-tests.ts` compares the parent of `built` with `built`. A test weakened
in an earlier commit of the same build does not appear. Found by reading the code on 2026-12-15.

## Acceptance criteria
- [ ] For a build of several commits, the section "Changed tests" lists a test file that only an earlier commit changed or removed
- [ ] Changes of other items of the same run do not appear in the section
- [ ] `npm run verify` passes
