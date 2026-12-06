---
type: story
blocked_by: [evolution/050-candidate-measures]
---
# A verifier key measures a candidate of a verify step by planted defects

## Goal
The verify step is never measured by itself. A candidate of a verify step is measured on a key: a
set of accepted builds with exactly one planted defect each, and the share of defects the verify
step finds.

## Context
Concept: `docs/evolution.md` (Measuring a candidate). Cut by `evolution/050-candidate-measures`,
whose throwaway worktrees the key reuses. Agents plant the defects; no tool of the project is
assumed.

- A defect has one kind: an unmet criterion, a breach of a rule, a missing test, a missing error
  path.
- An accepted build is the `built` commit of an item with delivery `verified`.

## Acceptance criteria
- [ ] A plant step takes an accepted build in a throwaway worktree, plants exactly one defect of a given kind and records its kind and place in `.oxolotl/evolution/key/`
- [ ] The key holds at least one defect of each kind
- [ ] A verify step run on the key reports "<n> of <m> found" and changes no file of the key
- [ ] The coach measures a candidate of a verify step on the key with the live step and the candidate, and the proposal shows both results per kind
- [ ] The worktrees of the key are gone afterwards
- [ ] `oxo check` and `npm run verify` pass
