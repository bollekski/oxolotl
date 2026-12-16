# Run report of run-hooks/020-all-events

<!-- end-report:start -->
## End report

Hooks react to every other event, user.needed among them

- Run: run_11448698ea40
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] A hook on `step.started` and `step.ended` starts once for each task of the run, tasks of fix rounds and the user's own steps included; the event names item and step, and `step.ended` the outcome `completed` or `failed`
  - evidence: test/cli/run-start.test.ts dispatches and waits for a custom step, fix-1 and inspect-1 and reads one step.started and one step.ended each, with item, step and both outcomes.
- [x] A hook on `feature.completed` starts once when the run delivers the last open item of a feature, with the feature's id, and not when an item of the feature is still open
  - evidence: test/cli/run-start.test.ts reports the feature once after the last of two stories, also on repeated finishes, and nothing while one is open; test/logic/run-hooks.test.ts still ends the run when the work tree cannot be read.
- [x] A hook on `run.merged` starts after `oxo run merge` and after an automatic merge, in the checkout the run started from, with the merge commit; a conflict starts none
  - evidence: test/cli/run-start.test.ts reads the event of run merge in the starting checkout with the merge commit; test/cli/run-through.test.ts checks the automatic merge and that a conflict sends no run.merged.
- [x] With a hook on `user.needed` the coordinator's brief tells it to report through `oxo` each time before it asks the user, with the question; the hook starts and its event carries item and question
  - evidence: test/cli/run-start.test.ts finds run needs-user in the coordinator's brief and reads two user.needed events with item and question for a question asked twice.
- [x] Without a hook on `user.needed` the brief does not contain that instruction
  - evidence: test/cli/run-start.test.ts starts a run with hooks on other events only and finds no run needs-user in the launch.
- [x] In a real run with a hook on `user.needed` that reaches a decision of the user, the hook starts before the answer; the evidence names the run
  - evidence: Scratch run run_777471e9697c (Claude coordinator, 2026-12-16): the user.needed hook ran at 12:23:02 with item and question and shows succeeded in run actions; at 12:23:23 the coordinator's terminal showed the question, still unanswered. The run was then closed without an answer.
- [x] `docs/domain-model.md` and `docs/cli-json.md` describe each event with its moment and fields
  - evidence: docs/domain-model.md (Command hooks) and docs/cli-json.md (run actions, run needs-user) list each event with moment, fields and working directory.
- [x] `npm run verify` passes
  - evidence: npm run verify passed on the reviewed code: typecheck, lint with one earlier warning in mods/oxolotl/main.js, and 1881 tests in 145 files.

### Worker points

- choice (build): Use run needs-user <run> <id> <question> for each question, including repeats. — Only the coordinator knows when a decision goes to the user. A worker question alone may be answered directly.
- choice (build): Report the task title’s step including its round suffix at dispatch and on the coordinator’s wait. — Custom steps and repeated checks stay distinct, and workers need no hook permissions.
- choice (build): Derive feature completion from current story and bug delivery at item end, excluding wontfix. — A previous first delivery cannot prove that a later addition is complete.
- action (build): Start a real run with a user.needed hook and record the run ID and hook output before answering a decision. — The current run started without this hook, and its snapshot cannot change. Criterion 6 requires a live decision.
- choice (review): When the work tree cannot be read for feature.completed, oxo warns on stderr, skips that event and still sends run.ended — A hook never changes the outcome of a run; before the fix the command failed after the item had ended.
- choice (review): A task that fails and is started again sends step.started and step.ended only once, with the first outcome — The criterion asks for one start per task; a later success of the same task reaches no hook.
- choice (review): The live proof of user.needed ended at the open question, without an answer — The criterion asks that the hook starts before the answer; the hook record and the waiting coordinator show that.

### Changed tests

- test/cli/run-start.test.ts: changed, 0 lines removed, 165 added
- test/cli/run-through.test.ts: changed, 11 lines removed, 24 added
- test/skills/skill.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_b03dab24f159 run-hooks/020-all-events build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 86132 tokens | Output: 13077 tokens | Cache read: 3500531 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 843574 ms | User messages: 0
- task_b946cb353896 run-hooks/020-all-events review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 44 tokens | Output: 19181 tokens | Cache read: 2287385 tokens | Cache write: 141882 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 975738 ms | User messages: 0
<!-- end-report:end -->
