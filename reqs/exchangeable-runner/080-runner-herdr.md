---
type: story
blocked_by: [exchangeable-runner/050-briefs-speak-oxo, exchangeable-runner/060-task-graph, exchangeable-runner/100-session-observation-contract]
review: required
---
# Runs work on herdr like on Orca

## Goal
A user in a terminal of the herdr app runs `oxo run start <story>` and the run reaches its end
report like on Orca, with tokens, cost, duration and user messages of its tasks; a later change
that lets Orca or herdr knowledge leak out of its adapter fails `npm run verify`.

## Context
- Adapter `src/logic/runner.herdr/` binds herdr-core (`hc`) with the primitives measured in
  story 010; the task graph and the wait from story 060. Add `herdr` to `vendorBrands` in
  `test/architecture/brands.ts` first.
- Composition: proposal from the feature spec, the CLI picks the runner from its environment.
- Help texts "Run it in an Orca terminal" name the capability instead.
- Readers of the session files come from the agent catalog (030); the task's session from the
  run store (060); session file places from story 010.
- After 030 to 100 every runner and agent binding sits in an implementation folder or the Orca
  host binding.
- Design: deliberately without design (CLI only).

## Acceptance criteria
- [ ] Against a fake `hc`, the adapter passes the contract test suite of story 060
- [ ] In an Orca terminal the CLI composes the Orca runner, in a terminal of the herdr app the herdr runner, elsewhere a run start exits 1 naming both
- [ ] For a finished herdr task of claude and of codex, `taskExecutions` reports agent, model, tokens and duration from the session files (fixture sessions)
- [ ] `oxo messages <id>` lists what the user typed into a herdr task's session, without the brief
- [ ] A task whose session file is missing reports `unavailable` with the path it looked for
- [ ] An architecture test fails when a file outside `runner.orca`, `runner.herdr`, the agent catalog's implementation and the Orca host binding imports one of them, except the composition roots
- [ ] `oxo --help` names no runner product, and `docs/components.md` names the steps to add a third runner
- [ ] A real run on herdr of one story with build and verify (default pipeline), coordinator claude, reaches its end report with usage of its tasks; the evidence names the commit and the run id
