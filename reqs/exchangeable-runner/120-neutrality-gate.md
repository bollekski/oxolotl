---
type: story
blocked_by: [exchangeable-runner/080-runner-herdr, exchangeable-runner/110-sessions-status-bar-contract]
---
# Architecture test proves the runner is exchangeable

## Goal
A later change that lets Orca or herdr knowledge leak out of its adapter fails `npm run verify`.

## Context
- `test/architecture/brands.ts` checks brands in `src/` and `docs/domain-model.md`.
- After 030 to 110 every runner and agent binding sits in an implementation folder or the Orca
  host binding.

## Acceptance criteria
- [ ] An architecture test fails when a file outside `runner.orca`, `runner.herdr`, the agent catalog's implementation and the Orca host binding imports one of them, except the composition roots
- [ ] The contract test suite of story 060 runs in `npm run verify` for every runner adapter in `src/logic/runner.*`, so a new adapter without it fails
- [ ] `docs/components.md` names the steps to add a third runner
