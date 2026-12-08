---
type: story
blocked_by: [exchangeable-runner/050-briefs-speak-oxo, exchangeable-runner/060-task-graph, exchangeable-runner/100-session-observation-contract]
review: required
built: 8b96f53485133e0c8f74b3ff2d6b5ef90ae1309e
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
  - evidence: test/logic/runner-contract.test.ts registers runner.herdr over test/fake-hc/hc (wired as the CLI wires it, test/logic/herdr-runner.ts); the run facade contract suite of story 060 passes for it.
- [x] In an Orca terminal the CLI composes the Orca runner, in a terminal of the herdr app the herdr runner, elsewhere a run start exits 1 naming both
  - evidence: test/cli/runner-choice.test.ts: with HC_TERMINAL_ID the CLI starts the coordinator through hc in the run's worktree; with neither variable run start exits 1 naming the herdr app and Orca. Orca terminals: test/cli/run-start.test.ts with ORCA_TERMINAL_HANDLE set in vitest.config.ts.
- [x] For a finished herdr task of claude and of codex, `taskExecutions` reports agent, model, tokens and duration from the session files (fixture sessions)
  - evidence: test/logic/runner-herdr.test.ts 'reports agent, model, effort, tokens and duration of a claude and a codex task from their session files' with fixture sessions of claude and codex.
- [x] `oxo messages <id>` lists what the user typed into a herdr task's session, without the brief
  - evidence: test/cli/runner-choice.test.ts 'oxo messages lists what the user typed into a herdr task's session, without the brief'; test/logic/runner-herdr.test.ts also leaves out hc's <hc> text.
- [x] A task whose session file is missing reports `unavailable` with the path it looked for
  - evidence: test/logic/runner-herdr.test.ts 'reports a task whose session file is missing as unavailable, with the folder it looked in' (the claude projects folder of the worker's cwd).
- [x] An architecture test fails when a file outside `runner.orca`, `runner.herdr`, the agent catalog's implementation and the Orca host binding imports one of them, except the composition roots
  - evidence: test/architecture/layers.test.ts 'rejects a runner or agent catalog implementation imported outside the composition roots, also in the Orca host binding' (fixture runner-bindings-outside-root): imports of runner.orca, runner.herdr or agent-catalog.builtin fail outside src/host/cli/main.ts, src/host/plugin-worker/main.ts and src/host/composition/index.ts. Stricter than asked: a plugin-worker file other than its main.ts fails too.
- [x] `oxo --help` names no runner product, and `docs/components.md` names the steps to add a third runner
  - evidence: test/cli/help.test.ts '--help, which holds every command's summary, names no runner product'; docs/components.md section 'Adding a runner' lists five steps.
- [x] A real run on herdr of one story with build and verify (default pipeline), coordinator claude, reaches its end report with usage of its tasks; the evidence names the commit and the run id
  - evidence: Commit 96e7a3e, run run_90279dd8 on herdr (hc 0.1.23, app 0.1.20), coordinator claude, default pipeline build and verify of story 010-greeting in a scratch repository: advance done, end report commit 1f1ab8a on run/010-greeting lists both tasks with agent, model, tokens and duration (task_1 15050 ms, task_2 11017 ms). The user accepted claude's folder-trust dialog of the coordinator by hand.
