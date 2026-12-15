# Run report of bugs/ids-with-leading-dash

<!-- end-report:start -->
## End report

# An id that starts with a dash reaches the runner's command line as an option

- Run: run_335789674d18
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Adding or moving a record to an id with a name that starts with `-`, at any level, is refused, and the message names the rule
  - evidence: test/cli/add.test.ts refuses -login, test/logic/work-relocate.test.ts refuses -e/f and debt/-d; by hand, move to -s and add bug -x exit 1 with 'Give each name without a leading dash'.
- [x] A file in the work store whose name starts with `-` is a finding of `oxo check` and cannot start a run
  - evidence: test/cli/check.test.ts reports invalid-record for -login, -login/child, debt/-slow and todos/-later; test/logic/run-start.test.ts refuses -ready without a runner call; by hand, run start refuses bugs/-b and todos/-t.
- [x] `npm run verify` passes
  - evidence: npm run verify exits 0 in the review: 1792 tests in 140 files pass.

### Changed tests

- test/cli/add.test.ts: changed, 0 lines removed, 5 added
- test/cli/check.test.ts: changed, 0 lines removed, 23 added
- test/logic/run-start.test.ts: changed, 0 lines removed, 10 added
- test/logic/work-relocate.test.ts: changed, 0 lines removed, 2 added

### Tasks

- task_714cf7b0e985 bugs/ids-with-leading-dash build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 49144 tokens | Output: 5520 tokens | Cache: 1692409 tokens | Cost: not available (agent did not report costs) | Duration: 329870 ms | User messages: 0
- task_aa53cc0d6a6c bugs/ids-with-leading-dash review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 24 tokens | Output: 8667 tokens | Cache: 743614 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 455886 ms | User messages: 0
<!-- end-report:end -->
