---
type: feature
---
# The user attaches anything to the events of a run

## Goal
A run reports what happens to it as events, and the user attaches actions to them: a command that
`oxo` runs with the event, or an agent session started with a skill and the event. With it the
user can deploy after every completed feature, open a pull request at the end of a run, or get a
push notification on their phone when the run waits for them, without oxolotl knowing any of
these products.

## Decisions (user, 2026-12-13)
- A hook only reacts. It never changes the outcome of a run: a failed hook shows as failed in the
  run's report, and the run goes on. Whatever must be able to stop a run is a step.
- Part of release-2, as an interface; the concrete deploys, pull requests and notifiers are the
  user's own actions behind it.

## Decisions (user, 2026-12-14, epic `pa`)
- One event concept: the events of the personal assistant (`pa/100-communication`) are these
  run events. That feature builds the events it needs first (`question.asked`,
  `question.answered`, `question.closed`, `run.ended`) with the names and JSON below; its PA
  adapter subscribes to them. This feature adds the user's `command` and `skill` actions and the
  remaining events.

## Proposal
- Events: `run.started`, `run.ended` with the outcome `completed`, `failed` or `aborted`,
  `step.started` and `step.ended` for every step including the user's own, `item.delivered`,
  `feature.completed`, `question.asked` (the run waits for the user), `question.answered`,
  `question.closed` (the run ended or the question became obsolete) and `merged`.
- Every event carries the same JSON: run, item or feature, step, branch, commit, outcome and a
  pointer to the report.
- Actions: `command` (oxo runs it and gives it the event on stdin) and `skill` (an agent session
  with that skill, agent setup and the event, like a step).
- `oxo` emits the events at the run's state transitions, not the runner, so hooks work on every
  runner and without a host (feature `release-2/060-host-neutral`).
- The coordinator purpose `deliver` becomes a `skill` hook on `run.ended`: one concept replaces
  a special case (axolotl principle, `north-star.md`).

## Context
- The coordinator starts `deliver` after the last item and `merge` from the last successful
  advance today (`src/data/project-settings.contract/index.ts`, feature `worker-skills`).
- A hook command runs with the same trust as the project's `verify` commands; the user's
  configuration is the authority, as for verify.
- The roadmap (`docs/software-factory-roadmap.md`, M4 step 3) asks for notification through a
  user-selected channel; `question.asked` serves it.
- Open: where hooks are configured (pipeline file, project settings or both) and whether a run
  can switch a hook off for itself.
- Open: what `merged` means under `merge: human`, when the user merges through oxolotl.
