---
type: story
blocked_by: [portable-views/040-host-contracts, exchangeable-runner/100-session-observation-contract]
review: required
built: b00cb33a4b3816c21b39909eb2fa8cb85974c4c6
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
  - evidence: npm run verify: 112 files, 1499 tests pass; the plugin-worker tests drive activate() and the moved handlers through test/fake-orca-host unchanged in their assertions (only import paths and setup: host.views, runIndexOf); one fixture path in test/architecture/record-files.test.ts follows the contract's rename
- [x] The facade imports no Host code and names no product; `test/architecture/` checks it
  - evidence: test/architecture/ui-facade.test.ts: src/host/ui-facade and src/host/ui-facade.contract import only *.contract and *.model units and name no vendor brand, comments included
- [x] A test composes the facade from fakes of every contract and answers `work.live` and a run start
  - evidence: test/ui-facade/compose.test.ts composes createUiFacade from fakes of ViewHost (workspaces, UI state, user settings, workbench) and ProjectServices (runs, observation, focus, runner, work, pipelines, sessions) and answers runs.start and work.live
