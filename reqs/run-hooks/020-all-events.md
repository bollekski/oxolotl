---
type: story
blocked_by: [run-hooks/010-command-hooks]
review: required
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
- [ ] A hook on `step.started` and `step.ended` starts once for each task of the run, tasks of fix rounds and the user's own steps included; the event names item and step, and `step.ended` the outcome `completed` or `failed`
- [ ] A hook on `feature.completed` starts once when the run delivers the last open item of a feature, with the feature's id, and not when an item of the feature is still open
- [ ] A hook on `run.merged` starts after `oxo run merge` and after an automatic merge, in the checkout the run started from, with the merge commit; a conflict starts none
- [ ] With a hook on `user.needed` the coordinator's brief tells it to report through `oxo` each time before it asks the user, with the question; the hook starts and its event carries item and question
- [ ] Without a hook on `user.needed` the brief does not contain that instruction
- [ ] In a real run with a hook on `user.needed` that reaches a decision of the user, the hook starts before the answer; the evidence names the run
- [ ] `docs/domain-model.md` and `docs/cli-json.md` describe each event with its moment and fields
- [ ] `npm run verify` passes
