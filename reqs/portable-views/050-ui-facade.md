---
type: story
blocked_by: [portable-views/040-host-contracts, exchangeable-runner/100-session-observation-contract]
review: required
---
# The request handlers become a UI facade without a product name

## Goal
Every request and event of the views is answered by one UI facade that depends only on contracts,
so Orca's plugin worker and a local server can host the same answers.

## Context
- Today the handlers live in `src/host/plugin-worker/*-handlers.ts`, `run*.ts`, `live.ts` and
  more, mixed with Orca calls.
- Uses the session observation contract of `exchangeable-runner/100` and the host contracts of
  story 040.
- Proposal: the facade as a component of its own with a contract the transport calls; the
  Orca plugin worker becomes its composition root.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] In Orca, every view, request and event works as before; existing tests pass unchanged in their assertions
- [ ] The facade imports no Host code and names no product; `test/architecture/` checks it
- [ ] A test composes the facade from fakes of every contract and answers `work.live` and a run start
