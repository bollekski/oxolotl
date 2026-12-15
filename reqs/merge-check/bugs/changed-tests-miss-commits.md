---
type: bug
review: required
built: 5bc928e4001fd87c0ad43aaa2bb98bc27185c44d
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
  - evidence: test/cli/run-through.test.ts reports early test removals across build commits, including a repeated dispatch before the final commit.
- [x] Changes of other items of the same run do not appear in the section
  - evidence: test/cli/run-through.test.ts checks the entire Changed tests section. It lists early.test.ts and excludes other.test.ts changed by the preceding item.
- [x] `npm run verify` passes
  - evidence: npm run verify passed typecheck, lint (one existing warning in mods/oxolotl/main.js) and 1793 tests in 140 files.
