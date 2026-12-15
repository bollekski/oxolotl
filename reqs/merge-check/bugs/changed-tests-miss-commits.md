---
type: bug
review: required
built: 5bc928e4001fd87c0ad43aaa2bb98bc27185c44d
verified: 37010b7b20efdee748971bc770c07aee9e49fab0 review
---
# # The report on changed tests misses all but the last commit of a build

## Goal
The end report lists every existing test file the item's build changed or removed, however many
commits the build has.

## Context
`src/logic/pipeline/changed-tests.ts` compares the parent of `built` with `built`. A test weakened
in an earlier commit of the same build does not appear. Found by reading the code on 2026-12-15.

## Acceptance criteria
- [x] For a build of several commits, the section "Changed tests" lists a test file that only an earlier commit changed or removed
  - evidence: test/cli/run-through.test.ts 'reports early test removals across build commits and excludes the preceding item': early.test.ts, removed only in the first of two build commits, is listed.
- [x] Changes of other items of the same run do not appear in the section
  - evidence: The same test compares the whole section: other.test.ts, changed by the preceding item of the run, does not appear, because the diff starts at the item's own first build dispatch.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1793 tests in 140 files pass.
