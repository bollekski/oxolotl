---
type: story
blocked_by: [evolution/020-candidate-gate]
---
# Agents plant defects that measure the verifier

## Goal
A candidate for a verify step gets its own measure: a set of accepted builds with one planted
defect each, and the share verify finds.

## Context
Concept: `docs/evolution.md` (Measuring a candidate). No tool of the project is assumed; a step
of the factory plants the defects.

## Acceptance criteria
- [ ] A plant step takes an accepted build and plants exactly one defect of one kind: unmet criterion, breach of a rule, missing test, missing error path; it records kind and place
- [ ] The key holds at least one row of each kind
- [ ] A verify step run on the key reports "<n> of <m> found" with each miss beside its planted defect, and changes no file of the key
- [ ] A candidate of a verify step is measured on the key, live against candidate
- [ ] `npm run verify` passes
