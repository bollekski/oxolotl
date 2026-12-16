# Run report of run-hooks/010-command-hooks

<!-- end-report:start -->
## End report

Commands react to the start of a run, the end of an item and the end of the run

- Run: run_11448698ea40
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] A run with a hook on each of the three events starts each command once per transition, in the run's checkout, with the event as JSON on stdin: event, run, item, branch, base, merge gate, commit, outcome and the path of the report, as far as the event has them
  - evidence: test/cli/run-start.test.ts reads the event from stdin in the worktree, compares every field and counts one start per transition on repeated finish and defer.
- [x] `run.ended` comes once: after the last item is done with `completed`, or with `stopped` or `deferred` when the user stops or defers an item
  - evidence: test/cli/run-start.test.ts checks one run.ended for completed, stopped and deferred; test/cli/run-through.test.ts checks it after an automatic merge and after a merge that conflicts.
- [x] Hooks of the project and of the user's own settings both start; a hook added, changed or removed in either place or in the run's worktree after the start has no effect on the running run
  - evidence: test/cli/run-start.test.ts starts hooks of both files, then changes both and the worktree's settings; only the original commands run.
- [x] `oxo` returns without waiting for the command; a command that takes longer than the call still ends and its outcome is kept
  - evidence: test/cli/run-start.test.ts lets the command wait for a file created after oxo returned, then reads succeeded.
- [x] `oxo` lists the actions of a run as JSON, also after it ended: event, action, and running, succeeded, failed with exit code and output, or, when its process is gone without a result, aborted with an unknown result and a sandbox of the agent named as possible cause
  - evidence: test/cli/run-start.test.ts reads running, succeeded and failed with exit 19 and output; test/data/run-checkouts.test.ts reads aborted with the sandbox as possible cause, also when the process number went to another user.
- [x] A command that fails or cannot start leaves the exit code and outcome of the `oxo` command and the course of the run unchanged
  - evidence: test/cli/run-start.test.ts finishes and defers with a hook that exits 19; test/data/run-checkouts.test.ts keeps a failed launch and only warns when the action cannot be stored.
- [x] An invalid hook, such as one with an unknown event or without an action, is refused when the run starts, before anything changes, with its file and the allowed values; `oxo check` reports it for the project settings
  - evidence: test/cli/run-start.test.ts refuses an invalid project hook and an invalid personal hook before a worktree exists, with file and allowed values, and oxo check reports the project hook.
- [x] Without hooks no process starts and the coordinator's brief is the same as before
  - evidence: test/cli/run-start.test.ts finds no action directory after a run without hooks; the build leaves src/logic/pipeline/coordinator-brief.ts untouched.
- [x] `docs/domain-model.md`, `docs/components.md` and `docs/cli-json.md` describe hooks, their two places, the event and the outcome, and say that a project hook runs commands on every computer that starts a run of the project
  - evidence: docs/domain-model.md (Command hooks), docs/components.md (run records) and docs/cli-json.md (run actions) cover places, events, outcomes and the warning about project hooks.
- [x] `npm run verify` passes
  - evidence: npm run verify passed at the review commit: typecheck, lint and 1875 tests in 144 files.

### Worker points

- choice (build): Use hooks with on and command in the project file and the shared personal settings.json on all hosts. — The same settings work for runs started from the CLI and the views.
- choice (build): List persistent command results with oxo run actions <run> --json. — A separate query works after completion without changing existing run responses.
- choice (build): Keep the hook snapshot in the local run record and claim each action in the shared Git directory. — All worktrees see the same frozen commands and retries cannot launch an action twice.
- choice (build): Use a detached process for each shell command and publish its result by rename. — The CLI returns immediately and can distinguish a missing worker from a completed command.
- choice (build): Send the report commit on end events and emit after successful advance including any automatic merge. — The command can locate the report and a refused advance does not signal completion.
- choice (review): item.ended and run.ended also come when the automatic merge is refused, such as on a conflict — The item is done at that point, and a later run merge sends neither event.
- choice (review): When oxo cannot store a hook action, it warns on stderr and goes on without the action — A hook never changes the outcome of a run; such an action is missing from run actions.

### Changed tests

- test/cli/run-start.test.ts: changed, 3 lines removed, 172 added
- test/cli/run-through.test.ts: changed, 1 lines removed, 23 added
- test/data/run-checkouts.test.ts: changed, 3 lines removed, 75 added
- test/skills/skill.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_ab2266f23375 run-hooks/010-command-hooks build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 92313 tokens | Output: 14589 tokens | Cache read: 4201246 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 624425 ms | User messages: 0
- task_bdd7e0b12884 run-hooks/010-command-hooks review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 30 tokens | Output: 16590 tokens | Cache read: 1234515 tokens | Cache write: 124334 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 381933 ms | User messages: 0
<!-- end-report:end -->
