---
type: story
review: required
built: 20c9a0304b2293a1142e58c2b636400b030eb4e4
---
# Commands react to the start of a run, the end of an item and the end of the run

## Goal
The user names a command for `run.started`, `item.ended` or `run.ended`, in the project or in their own
settings. `oxo` starts it at that transition and the user reads its outcome with the run.

## Context
The feature `run-hooks` holds the decisions, the events and the measured facts; read it first. This
story builds the way from the settings to the outcome; later stories add events and kinds of action.

- Project settings: `src/data/project-settings.contract/`. The user's own settings:
  `src/host/user-settings.contract/`, with one implementation per host.
- Items end in `run advance` (`done`), `run finish` and `run defer`. The end of the run is derived: its last
  item is done, or the user stopped or deferred one.
- `oxo` fixes the hooks of both places in the run's record at the start
  (`src/data/run-checkouts.contract/`), beside which worker points are kept too.
- This story starts every action without waiting; the process outlives the `oxo` call.
- The settings key, the shape of a hook and the command that lists outcomes are the builder's choice.
  Proposal: `"hooks": [{ "on": "run.ended", "command": "./notify.sh" }]`.
- Fits one session: one settings key read in two places, one component that starts actions and keeps
  their outcome, three places that emit and one command. It is the largest story of the feature.

## Acceptance criteria
- [x] A run with a hook on each of the three events starts each command once per transition, in the run's checkout, with the event as JSON on stdin: event, run, item, branch, base, merge gate, commit, outcome and the path of the report, as far as the event has them
  - evidence: test/cli/run-start.test.ts reads stdin in the worktree and checks event fields and counts on repeated finish and defer. test/cli/run-through.test.ts covers advance.
- [x] `run.ended` comes once: after the last item is done with `completed`, or with `stopped` or `deferred` when the user stops or defers an item
  - evidence: test/cli/run-start.test.ts checks one run.ended for completed, stopped and deferred and none after the first of two completed items.
- [x] Hooks of the project and of the user's own settings both start; a hook added, changed or removed in either place or in the run's worktree after the start has no effect on the running run
  - evidence: test/cli/run-start.test.ts removes project hooks, replaces personal hooks and writes invalid hooks in the worktree. Only the original commands run.
- [x] `oxo` returns without waiting for the command; a command that takes longer than the call still ends and its outcome is kept
  - evidence: test/cli/run-start.test.ts releases a waiting command with a file created after the CLI returns and observes succeeded.
- [x] `oxo` lists the actions of a run as JSON, also after it ended: event, action, and running, succeeded, failed with exit code and output, or, when its process is gone without a result, aborted with an unknown result and a sandbox of the agent named as possible cause
  - evidence: test/cli/run-start.test.ts reads running, succeeded and failed with exit 19 and stderr after completion. test/data/run-checkouts.test.ts checks aborted and its sandbox explanation.
- [x] A command that fails or cannot start leaves the exit code and outcome of the `oxo` command and the course of the run unchanged
  - evidence: test/data/run-checkouts.test.ts records a failed launch for a missing checkout. test/cli/run-through.test.ts still merges on advance with a missing command. Finish and defer succeed despite exit 19.
- [x] An invalid hook, such as one with an unknown event or without an action, is refused when the run starts, before anything changes, with its file and the allowed values; `oxo check` reports it for the project settings
  - evidence: test/cli/run-start.test.ts refuses unknown project events and missing personal commands before worktree creation and checks the invalid-setting finding.
- [x] Without hooks no process starts and the coordinator's brief is the same as before
  - evidence: test/cli/run-start.test.ts checks that a run without hooks creates no action directory. test/logic/run-start.test.ts checks the unchanged coordinator brief.
- [x] `docs/domain-model.md`, `docs/components.md` and `docs/cli-json.md` describe hooks, their two places, the event and the outcome, and say that a project hook runs commands on every computer that starts a run of the project
  - evidence: docs/domain-model.md (Command hooks), docs/components.md (Run records) and docs/cli-json.md (run actions) cover both sources, events, results and project command trust.
- [x] `npm run verify` passes
  - evidence: npm run verify passed typecheck, lint and all 1871 tests in 144 files.
