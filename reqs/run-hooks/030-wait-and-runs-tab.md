---
type: story
blocked_by: [run-hooks/010-command-hooks]
review: required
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
- [ ] With `wait: true` the next task of the run starts only after the command ended; without it the run goes on at once
- [ ] Several waiting hooks on one event run one after the other, those of the project first, in the order of the file
- [ ] A waiting command that fails is kept as failed, and the run goes on
- [ ] `timeout` also holds above ten minutes: an action longer than one shell call of the coordinator is waited for until it ends or its timeout is up
- [ ] When the timeout is up, the run goes on, the action keeps running, and its outcome says that the wait was exceeded; without `timeout` the wait ends after ten minutes
- [ ] `timeout` without `wait: true` and an invalid value are refused like an invalid hook
- [ ] The coordinator's brief speaks of waiting only when a hook of the run waits
- [ ] The tab Runs shows for the chosen run each action with event, action and outcome (running, succeeded, failed with exit code and output, aborted, wait exceeded), in English and German, also after the run ended; a run without actions says so, and a failed read shows its error there
- [ ] `docs/domain-model.md` and `docs/cli-json.md` describe `wait` and `timeout`
- [ ] `npm run verify` passes
