---
type: story
blocked_by: [exchangeable-runner/050-briefs-speak-oxo, exchangeable-runner/060-task-graph, exchangeable-runner/100-session-observation-contract]
review: required
built: 8b96f53485133e0c8f74b3ff2d6b5ef90ae1309e
verified: 2f37495b6526f4d512ff19b622e31fbdb4e23376 review-codex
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
- [x] Against a fake `hc`, the adapter passes the contract test suite of story 060
  - evidence: Passed the story 060 run facade contract suite for runner.herdr using test/fake-hc/hc through test/logic/herdr-runner.ts (test/logic/runner-contract.test.ts).
- [x] In an Orca terminal the CLI composes the Orca runner, in a terminal of the herdr app the herdr runner, elsewhere a run start exits 1 naming both
  - evidence: test/cli/run-start.test.ts passed with ORCA_TERMINAL_HANDLE set. test/cli/runner-choice.test.ts passed with HC_TERMINAL_ID set and asserted a launch through hc in the run worktree, and without either variable asserted exit 1 and both product names.
- [x] For a finished herdr task of claude and of codex, `taskExecutions` reports agent, model, tokens and duration from the session files (fixture sessions)
  - evidence: test/logic/runner-herdr.test.ts passed: the Claude and Codex session fixtures produce each task's agent, model, input/output/cache tokens and duration.
- [x] `oxo messages <id>` lists what the user typed into a herdr task's session, without the brief
  - evidence: test/cli/runner-choice.test.ts passed: oxo messages returned the typed message and omitted the task brief. test/logic/runner-herdr.test.ts also checks that hc-generated text is omitted.
- [x] A task whose session file is missing reports `unavailable` with the path it looked for
  - evidence: test/logic/runner-herdr.test.ts passed: a missing session returns unavailable with the exact Claude projects folder it searched, for execution metrics and messages.
- [x] An architecture test fails when a file outside `runner.orca`, `runner.herdr`, the agent catalog's implementation and the Orca host binding imports one of them, except the composition roots
  - evidence: test/architecture/layers.test.ts passed, exercising rejected imports of runner.orca, runner.herdr and agent-catalog.builtin outside composition roots, including the Orca host binding, and allowed imports at the roots.
- [x] `oxo --help` names no runner product, and `docs/components.md` names the steps to add a third runner
  - evidence: test/cli/help.test.ts passed the runner product name check. The Adding a runner section of docs/components.md lists five steps for wiring a third adapter and adding its tests.
- [x] A real run on herdr of one story with build and verify (default pipeline), coordinator claude, reaches its end report with usage of its tasks; the evidence names the commit and the run id
  - evidence: Checked the real herdr run run_90279dd8 of build commit 96e7a3e against the 010-greeting end report at scratch commit 1f1ab8a. The default pipeline with Claude coordinator reached run advance: done. Both build (15050 ms) and verify (11017 ms) completed with agent, model and token counts reported. The run used hc 0.1.23 and app 0.1.20, and the user accepted the coordinator’s Claude folder-trust dialog.
