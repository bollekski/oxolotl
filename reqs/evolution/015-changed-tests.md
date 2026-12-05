---
type: story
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

- A test file is a file that matches the project's test globs. The setting moves here from
  `evolution/090-replay-set`, which reuses it for its hidden tests.
- The diff of a build runs from the parent of `built` to `built`. An existing test file is one
  that exists at the parent; a test file the build adds is no finding.
- The fact is computed, not judged: verify decides whether a criterion asks for the change or the
  test was weakened.

## Acceptance criteria
- [ ] The project settings accept `tests` as a list of globs; `oxo check` reports a value that is no list of strings; `docs/cli-json.md` names the setting
- [ ] The setup of the factory asks for the test globs and proposes them from the project's files
- [ ] The end report of an item lists every existing test file the build changed or removed, with the count of removed and added lines; without `tests` it says that the test globs are not set
- [ ] The verify brief asks the verifier to judge each listed file: a criterion asks for the change, or a finding "weakened test" in the run report; a test on the brief shows it
- [ ] The coach brief `.oxolotl/evolution/coach.md` counts weakened-test findings per step and agent, model and effort
- [ ] `npm run verify` passes
