---
type: story
blocked_by: [exchangeable-runner/050-briefs-speak-oxo, exchangeable-runner/070-wait-on-primitives]
---
# Runs work on herdr

## Goal
A user in a terminal of the herdr app runs `oxo run start <story>` and the run reaches its end report like on Orca.

## Context
- Adapter `src/logic/runner.herdr/` binds herdr-core (`hc`) with the primitives measured in story 010; the task graph
  from 060 and 070. Add `herdr` to `vendorBrands` in `test/architecture/brands.ts` first.
- Composition: proposal from the feature spec, the CLI picks the runner from its environment.
- Help texts "Run it in an Orca terminal" name the capability instead.
- Design: deliberately without design (CLI only).

## Acceptance criteria
- [ ] Against a fake `hc`, the adapter passes the contract test suite of story 060
- [ ] In an Orca terminal the CLI composes the Orca runner, in a terminal of the herdr app the herdr runner, elsewhere a run start exits 1 naming both
- [ ] A real run on herdr of one story with build and verify (default pipeline), coordinator claude, reaches its end report; the evidence names the commit and the run id
- [ ] `oxo --help` names no runner product
