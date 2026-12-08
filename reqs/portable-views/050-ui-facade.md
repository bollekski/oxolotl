---
type: story
blocked_by: [portable-views/040-host-contracts, exchangeable-runner/100-session-observation-contract]
review: required
built: b00cb33a4b3816c21b39909eb2fa8cb85974c4c6
verified: fc63ca70c46fdd2892639bf6fce82cbed6cc7f8f review-codex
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
- [x] In Orca, every view, request and event works as before; existing tests pass unchanged in their assertions
  - evidence: npm run verify passed 1,501 tests in 112 files. The fake Orca host exercises routing through activate(), and map-live.test.ts checks delivery of the agent state event. Existing assertions check the same behavior. The expected fixture path in record-files.test.ts follows the contract rename.
- [x] The facade imports no Host code and names no product; `test/architecture/` checks it
  - evidence: test/architecture/ui-facade.test.ts checks that the facade and its contract import only contracts and models and name no vendor, including in comments. Its fixtures reject host implementations, packages and dynamic imports with an unresolved specifier.
- [x] A test composes the facade from fakes of every contract and answers `work.live` and a run start
  - evidence: test/ui-facade/compose.test.ts supplies fake host and project contracts, starts a run with runs.start and checks that work.live returns its worker and the observed agent.
