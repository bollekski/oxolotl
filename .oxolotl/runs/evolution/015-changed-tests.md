# Run report of evolution/015-changed-tests

<!-- end-report:start -->
## End report

Verify and coach see the existing tests a build changed or removed

- Run: run_a129d2518f4e
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The project settings accept `tests` as a list of globs; `oxo check` reports a value that is no list of strings; `docs/cli-json.md` names the setting
  - evidence: src/data/project-settings.json/context.ts testsOf; test/data/project-settings.test.ts; test/cli/check.test.ts 'check with test globs'; docs/cli-json.md check section names tests
- [x] The setup of the factory asks for the test globs and proposes them from the project's files
  - evidence: skills/setup/SKILL.md step 6 proposes globs from git ls-files, waits for the answer, writes tests
- [x] The end report of an item lists every existing test file the build changed or removed, with the count of removed and added lines; without `tests` it says that the test globs are not set
  - evidence: src/logic/pipeline/changed-tests.ts via end-report.ts; test/logic/run-defer.test.ts changed-tests cases incl. globs not set; test/data/run-checkouts.test.ts fileChanges against a real repo
- [x] The verify brief asks the verifier to judge each listed file: a criterion asks for the change, or a finding "weakened test" in the run report; a test on the brief shows it
  - evidence: src/logic/pipeline/brief.ts changedTestsJudgement; test/logic/run-start.test.ts 'asks the verifier to judge each existing test file'
- [x] The coach brief `.oxolotl/evolution/coach.md` counts weakened-test findings per step and agent, model and effort
  - evidence: .oxolotl/evolution/coach.md step 1 table of weakened-test findings per step and per agent, model and effort
- [x] `npm run verify` passes
  - evidence: npm run verify on 0075355: 95 files, 1206 tests passed, typecheck and lint clean

### Tasks

- task_a5869ae02770 evolution/015-changed-tests claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 72 tokens | Output: 32444 tokens | Cache: 4084915 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 447131 ms
- task_6f09838f8d14 evolution/015-changed-tests review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 20 tokens | Output: 4619 tokens | Cache: 431520 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 151336 ms
<!-- end-report:end -->
