# Run report of merge-check/bugs/changed-tests-miss-commits

<!-- end-report:start -->
## End report

# The report on changed tests misses all but the last commit of a build

- Run: run_1078ac562792
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] For a build of several commits, the section "Changed tests" lists a test file that only an earlier commit changed or removed
  - evidence: test/cli/run-through.test.ts 'reports early test removals across build commits and excludes the preceding item': early.test.ts, removed only in the first of two build commits, is listed.
- [x] Changes of other items of the same run do not appear in the section
  - evidence: The same test compares the whole section: other.test.ts, changed by the preceding item of the run, does not appear, because the diff starts at the item's own first build dispatch.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1793 tests in 140 files pass.

### Changed tests

- test/cli/run-through.test.ts: changed, 3 lines removed, 59 added
- test/logic/run-defer.test.ts: changed, 2 lines removed, 3 added
- test/logic/run-start.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_d5e41a6bd413 merge-check/bugs/changed-tests-miss-commits build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 60807 tokens | Output: 6864 tokens | Cache: 2183743 tokens | Cost: not available (agent did not report costs) | Duration: 1494220 ms | User messages: 2
- task_ccf153bfc549 merge-check/bugs/changed-tests-miss-commits review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 9765 tokens | Cache: 1129366 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 270654 ms | User messages: 0
<!-- end-report:end -->
