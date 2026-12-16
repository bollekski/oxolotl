---
type: story
blocked_by: [run-hooks/010-command-hooks]
review: required
built: 2865df0666fc01d060f217bc2b97d7686812f790
verified: 2651bf75905882d038cff8b6fac45aaad3284d5b review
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
  - evidence: run dispatch refuses while hooksPending (src/data/run-checkouts.git/hooks.ts) and starts the worker beside a running hook without wait; test/cli/run-start.test.ts covers both.
- [x] Several waiting hooks on one event run one after the other, those of the project first, in the order of the file
  - evidence: One detached batch runs the waiting hooks of an event in sequence; test/cli/run-start.test.ts reads the order A, B from the project file, then C from the personal settings.
- [x] A waiting command that fails is kept as failed, and the run goes on
  - evidence: test/cli/run-start.test.ts keeps exit code 19 and stderr of a waiting hook as failed, runs the next hook and then dispatches.
- [x] `timeout` also holds above ten minutes: an action longer than one shell call of the coordinator is waited for until it ends or its timeout is up
  - evidence: The batch process holds the deadline, run wait-hooks answers pending after at most 540 seconds and is repeated. test/cli/run-start.test.ts uses timeout 900 over two calls with a shortened call time; no wait of more than ten minutes was run for real.
- [x] When the timeout is up, the run goes on, the action keeps running, and its outcome says that the wait was exceeded; without `timeout` the wait ends after ten minutes
  - evidence: test/cli/run-start.test.ts dispatches after a timeout of 1 second, sees wait_exceeded and the command finishing later. Without timeout runWaitingActions uses defaultHookTimeout = 600 (read in the code, no test waits ten minutes).
- [x] `timeout` without `wait: true` and an invalid value are refused like an invalid hook
  - evidence: isCommandHook in src/data/project-settings.contract refuses them; test/cli/run-start.test.ts checks seven invalid combinations before a run is created.
- [x] The coordinator's brief speaks of waiting only when a hook of the run waits
  - evidence: coordinator-brief.ts adds the run wait-hooks instruction only with waitForHooks; test/cli/run-start.test.ts finds it with a waiting hook and not without one.
- [x] The tab Runs shows for the chosen run each action with event, action and outcome (running, succeeded, failed with exit code and output, aborted, wait exceeded), in English and German, also after the run ended; a run without actions says so, and a failed read shows its error there
  - evidence: test/plugin-ui/runs-page.test.ts shows event, command and all five outcomes in both languages for an ended run, the empty state and the read error; test/plugin-worker/runs.test.ts checks the request runs.actions behind it. Not looked at in the host; steps in docs/live-check/run-hooks-030-wait-and-runs-tab.md.
- [x] `docs/domain-model.md` and `docs/cli-json.md` describe `wait` and `timeout`
  - evidence: docs/domain-model.md (Command hooks) and docs/cli-json.md (run wait-hooks, run actions) describe wait, timeout, the default of 600 seconds and the expiry.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 on the reviewed code: 1895 tests in 145 files, one earlier lint warning in mods/oxolotl/main.js.
