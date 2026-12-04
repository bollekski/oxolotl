---
type: story
blocked_by: [evolution/020-candidate-gate, evolution/050-step-measures]
---
# Live step and candidate run on small cases built from the pattern

## Goal
Before the user decides, the coach measures its candidate cheaply: on a few small cases that
trigger the pattern, run once with the live step and once with the candidate.

## Context
Concept: `docs/evolution.md` (Measuring a candidate).

- A case is a start commit and a short item; it lives under `.oxolotl/evolution/cases/` and stays
  for later candidates.
- Each run uses a throwaway worktree.

## Acceptance criteria
- [ ] The coach writes at least two cases for its pattern
- [ ] Each case runs with the live step and with the candidate in a throwaway worktree, and the worktrees are gone afterwards
- [ ] The proposal shows both measures per case: gates green at the first verify, fix rounds, findings, tokens and time
- [ ] The user still decides with one answer
- [ ] `npm run verify` passes
