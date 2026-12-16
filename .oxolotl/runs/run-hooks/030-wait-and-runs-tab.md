# Run report of run-hooks/030-wait-and-runs-tab

<!-- end-report:start -->
## End report

A run waits for an action, and the tab Runs shows every outcome

- Run: run_11448698ea40
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (build): Wait with run wait-hooks and guard dispatch while a hook is pending. — Each CLI call fits the coordinator's shell budget while the detached batch keeps the hook's own deadline and order.
- choice (build): Use whole seconds for timeout and keep wait_exceeded visible after the command exits. — Seconds match run wait, and the saved status explains why the coordinator continued.
- choice (build): Read actions independently of worker status in the selected run. — A command can finish or a merge can start an action after the coordinator session closes.
- action (build): Check the Orca Runs view with docs/live-check/run-hooks-030-wait-and-runs-tab.md. — Confirm the action states and wrapping in both languages and themes. The development plugin has been reloaded.
- choice (review): run actions and the tab Runs list actions in the order they started, read from the creation time of each record — Directory order mixed them up, and the creation time needs no new field in the record.
- choice (review): Each row in Runs names item, step or feature behind the event — The same hook fires per item and step, so the rows looked identical.
- action (review): Go through docs/live-check/run-hooks-030-wait-and-runs-tab.md in the tab Runs — The review proved the view by tests only, and the user accepts UI by hand.

### Changed tests

- test/cli/run-start.test.ts: changed, 0 lines removed, 104 added
- test/herdr-app/host.test.ts: changed, 0 lines removed, 1 added
- test/logic/run-hooks.test.ts: changed, 0 lines removed, 1 added
- test/plugin-ui/runs-page.test.ts: changed, 0 lines removed, 72 added
- test/plugin-worker/run.test.ts: changed, 0 lines removed, 1 added
- test/plugin-worker/runs.test.ts: changed, 0 lines removed, 1 added
- test/skills/skill.test.ts: changed, 0 lines removed, 1 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_7e7ae61f4af7 run-hooks/030-wait-and-runs-tab build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 140532 tokens | Output: 25595 tokens | Cache read: 5607711 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 733068 ms | User messages: 0
- task_11ab0882aba8 run-hooks/030-wait-and-runs-tab review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 30 tokens | Output: 13830 tokens | Cache read: 1185542 tokens | Cache write: 120101 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 369126 ms | User messages: 0
<!-- end-report:end -->
