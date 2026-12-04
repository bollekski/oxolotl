---
type: story
blocked_by: [evolution/010-retrospective-by-hand]
---
# A gate refuses a candidate that changes more than one thing

## Goal
A candidate holds the rights of the coach without trusting its brief: `oxo check` refuses every
candidate that is not exactly one change of one existing step.

## Context
Concept: `docs/evolution.md` (Candidate and history, Rights).

- Rights at run time are deferred (`evolution/110-step-writes`); this gate checks the result.

## Acceptance criteria
- [ ] `oxo check` reports an error when `.oxolotl/evolution/steps/` holds more than one file
- [ ] `oxo check` reports an error when the candidate names a step missing from `.oxolotl/steps/`
- [ ] `oxo check` reports an error when the candidate changes `kind`, more than one frontmatter field, or frontmatter and brief together
- [ ] `oxo check` reports an error when a candidate has no `.oxolotl/evolution/proposal.md`
- [ ] `oxo check` reports an error when a line of `.oxolotl/evolution/history.md` lacks date, step, `promoted` or `rejected`, or reason
- [ ] Each error is covered by a test; `docs/cli-json.md` names the findings
- [ ] `npm run verify` passes
