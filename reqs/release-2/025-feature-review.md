---
type: feature
---
# A feature is reviewed as a whole once a run completes it

## Goal
When a run delivers the last open story or bug of a feature, a review step checks the feature as
a whole against its goal: how its stories fit together, what falls between them, and whether the
feature does what it promised. This happens before the run's branch is merged. A feature that the
run covers only in part gets no feature review in that run.

## Decisions (user, 2026-12-13)
- Trigger: the run completes the feature, i.e. delivers its last open unit, before the merge of
  the run's branch.
- What happens with the findings is up to the user and lives in the step's brief, which is free
  text. Examples: "turn each finding into a bug under the feature", "send the findings to the
  affected stories as fix rounds", "fix them right away on the run's branch". oxolotl offers the
  means for each of these; it does not pick one.
- The feature review is a step, not a hook: it can change the run's outcome, and a hook never does
  (feature `release-2/065-run-hooks`).

## Context
- Today a run works only stories, bugs, todos and debts; a step is `build`, `verify` or `fix`
  (`src/logic/pipeline.contract/index.ts`). A step for a feature is new scope.
- The event "feature completed" is the same that `release-2/065-run-hooks` emits.
- Open: whether a feature carries a verdict of its own, which automatic merge would then need, or
  whether the review reaches the run's outcome only through the items it changes. Feature
  `release-2/040-merge-check` holds the bug that a later review hides an earlier objection.
- Open: how a pipeline names the feature review step and its brief.
