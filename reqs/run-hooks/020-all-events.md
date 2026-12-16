---
type: story
blocked_by: [run-hooks/010-command-hooks]
review: required
built: 96a35a85ea790c5cad1b690637b129371a6b8346
verified: 5abf4b772fd8027a7132ca4c2b07887f3c1fecdc review
---
# Hooks react to every other event, user.needed among them

## Goal
The user attaches a hook to `step.started`, `step.ended`, `feature.completed`, `run.merged` and
`user.needed`, so that a run can, for example, reach them while it waits for their decision.

## Context
The feature `run-hooks` holds the decisions; story 010 built settings, start and outcome of an action.

- `user.needed`: today the coordinator asks the user only in its terminal (`userQuestion` in
  `src/logic/pipeline/brief-texts.ts`). It calls `oxo` before it asks. `run ask` reaches the coordinator,
  not the user, and is no `user.needed` by itself.
- `step.ended` is emitted on the coordinator's side (proposal of the feature), so that no hook depends
  on the rights of a worker.
- `feature.completed` is derived from the delivery of the feature's items where the run works.
- A merge with plain `git` or through a mapped merge skill triggers nothing.
- Fits one session: five more places that emit through the component of 010, one short command and one
  line of the brief.

## Acceptance criteria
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
