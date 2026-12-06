---
type: story
review: required
built: 74df3220143392eee31059b12a34505c4aea0481
---
# Verify and coach see the existing tests a build changed or removed

## Goal
A build that loosens an existing test to turn it green no longer slips past the inner loop:
oxolotl names every existing test file the build changed or removed, the verify step judges each
one, and the coach counts them per step.

## Context
Concept: `docs/evolution.md` (Corrections by people). Anthropic found over 100 weakened
assertions in tests its agent had ported; the tests passed while the code was wrong. Examples of
a weakened test: `expect(x).toBe(3)` becomes `expect(x).toBeDefined()`, a test case is deleted
or skipped, an expected error text is changed to match a wrong output.

- A test file is a file that matches the project's test globs. A later replay set reuses the
  setting for its hidden tests.
- The diff of a build runs from the parent of `built` to `built`. An existing test file is one
  that exists at the parent; a test file the build adds is no finding.
- The fact is computed, not judged: verify decides whether a criterion asks for the change or the
  test was weakened.

## Acceptance criteria
- [x] The project settings accept `tests` as a list of globs; `oxo check` reports a value that is no list of strings; `docs/cli-json.md` names the setting
  - evidence: src/data/project-settings.json/context.ts testsOf; test/data/project-settings.test.ts 'reads the test globs' and 'rejects the context' rows for tests; test/cli/check.test.ts 'check with test globs': check exits 1 and names the value; docs/cli-json.md check section names `tests`
- [x] The setup of the factory asks for the test globs and proposes them from the project's files
  - evidence: skills/setup/SKILL.md step 6 asks for the test globs, proposes them from the tracked files and writes `tests`
- [x] The end report of an item lists every existing test file the build changed or removed, with the count of removed and added lines; without `tests` it says that the test globs are not set
  - evidence: src/logic/pipeline/changed-tests.ts via end-report.ts; test/logic/run-defer.test.ts 'lists the existing test files the build changed or removed' and 'says so in the changed tests' (none, no build, globs not set); git diff in test/data/run-checkouts.test.ts fileChanges
- [x] The verify brief asks the verifier to judge each listed file: a criterion asks for the change, or a finding "weakened test" in the run report; a test on the brief shows it
  - evidence: src/logic/pipeline/brief.ts changedTestsJudgement; test/logic/run-start.test.ts 'asks the verifier to judge each existing test file the build changed or removed'
- [x] The coach brief `.oxolotl/evolution/coach.md` counts weakened-test findings per step and agent, model and effort
  - evidence: .oxolotl/evolution/coach.md step 1: weakened-test findings counted per step and per agent, model and effort
- [x] `npm run verify` passes
  - evidence: npm run verify passed: 95 files, 1206 tests
