---
type: story
blocked_by: [run-hooks/010-command-hooks]
review: required
built: 2865df0666fc01d060f217bc2b97d7686812f790
---
# A run waits for an action, and the tab Runs shows every outcome

## Goal
The user decides per hook whether the run waits for it, and sees in the tab Runs what became of each
action.

## Context
Design: deliberately without design (user, 2026-12-16).

The feature `run-hooks` holds the decisions on `wait` and `timeout` and the proposals for the default
timeout and the order.

- An agent's shell call may take ten minutes (`defaultWaitSeconds` in `src/host/cli/main.ts`). For a longer
  `timeout` the coordinator waits in several calls, as it does with `run wait`.
- The tab Runs already lists the worker points of the chosen run; the outcomes stand beside them.
- The native views of other hosts are out of scope, as they were for worker points.
- Fits one session: two fields of a hook, the waiting in the component of 010, one sentence of the brief
  and one section of a page.

## Acceptance criteria
- [x] With `wait: true` the next task of the run starts only after the command ended; without it the run goes on at once
  - evidence: test/cli/run-start.test.ts refuses dispatch while a waiting command is held and starts the worker while a nonwaiting command is held.
- [x] Several waiting hooks on one event run one after the other, those of the project first, in the order of the file
  - evidence: test/cli/run-start.test.ts observes A, B and C in sequence from two project hooks and then the personal hook.
- [x] A waiting command that fails is kept as failed, and the run goes on
  - evidence: test/cli/run-start.test.ts saves exit code 19 and stderr from a waiting hook, then runs the final hook and dispatches successfully.
- [x] `timeout` also holds above ten minutes: an action longer than one shell call of the coordinator is waited for until it ends or its timeout is up
  - evidence: test/cli/run-start.test.ts configures 900 seconds, sees pending across two separate CLI calls, then releases the command. The detached batch keeps the deadline while run wait-hooks limits each call to 540 seconds.
- [x] When the timeout is up, the run goes on, the action keeps running, and its outcome says that the wait was exceeded; without `timeout` the wait ends after ten minutes
  - evidence: test/cli/run-start.test.ts verifies timeout releases dispatch while the command remains able to write its result, and wait_exceeded remains visible. defaultHookTimeout is 600 seconds in project-settings.contract.
- [x] `timeout` without `wait: true` and an invalid value are refused like an invalid hook
  - evidence: test/cli/run-start.test.ts refuses timeout with missing or false wait, a nonboolean wait and nonpositive, fractional or nonnumeric timeout values.
- [x] The coordinator's brief speaks of waiting only when a hook of the run waits
  - evidence: test/cli/run-start.test.ts checks the coordinator brief includes run wait-hooks with a waiting hook and omits it with a nonwaiting hook.
- [x] The tab Runs shows for the chosen run each action with event, action and outcome (running, succeeded, failed with exit code and output, aborted, wait exceeded), in English and German, also after the run ended; a run without actions says so, and a failed read shows its error there
  - evidence: test/plugin-ui/runs-page.test.ts renders the selected ended run's event, command, five outcomes and failure details in both languages and exercises empty and read-error states. Manual check steps are in docs/live-check/run-hooks-030-wait-and-runs-tab.md.
- [x] `docs/domain-model.md` and `docs/cli-json.md` describe `wait` and `timeout`
  - evidence: docs/domain-model.md (Command hooks) and docs/cli-json.md (run wait-hooks and run actions) describe both settings and how expiry works.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 with 1,893 tests in 145 files. The existing lint warning in mods/oxolotl/main.js did not fail the gate.
