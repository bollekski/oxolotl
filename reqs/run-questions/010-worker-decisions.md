---
type: story
refs: [docs/domain-model.md]
disposition: ready-for-human
built: a5c864f1041d08117329f03a7126b94a5e9053ca
---
# Decide what happens with the decisions a worker reports at the end of its task

## Goal
No decision a worker took on its own or left to the user during a run lives only in its terminal
or its `worker_done` mail: the user finds each one after the run and answers it, and the answer
has a consequence.

## Context
Case of 2026-12-06: the build task of `evolution/015-changed-tests` (run `run_a129d2518f4e`,
commits `74df322` and `0075355`) ended with three points "to decide":

- A choice inside the story's latitude: `oxo check` stops with exit 1 on an invalid `tests`
  value, as it does for `principles`, and reports no finding in its JSON output.
- A consequence of the design, reported as a decision: the verify brief is written when the run
  starts, before the build, so the verifier derives the list of changed tests from the diff
  parent-of-`built`..`built` itself.
- An action for the user: this repository sets no `tests` in `.oxolotl/oxolotl.json`.

The points reached the worker's terminal and the body of its `worker_done` mail, nothing else.
Story, end report, feature and `docs/adr/` carry none of them; the verifier ticked every
criterion. The three points are still unanswered; the discussion answers them as its first cases.

- `docs/domain-model.md` ("Decisions") says agents record decisions they make during a run as
  proposed decisions with `refs` to the story. No brief tells a worker so, and no worker does it.
- The feature `run-questions` covers questions a run needs answered, the list "Needs you" among
  them. This story covers what a worker decided or left open and reports afterwards.

Decided with the user on 2026-12-07:

- Such decisions do not become ADRs, not even `proposed`. `docs/adr/` holds only decisions that
  are hard to reverse.

## Questions to discuss
- Which kinds of reported points exist (a choice to confirm, an explanation, an action for the
  user, others), and does each kind need a place of its own?
- Where does each kind land: an addendum to the item, a section of the end report, the list of
  `run-questions`, a todo, a bug, or a place not named yet?
- Who records it: the worker through an `oxo` command, the verifier, or the coordinator?
- Does the run wait for an answer, or go on and leave the point open?
- How does the user answer, and what does a "no" start: a fix round, a bug, a story?
- Does the coach read the answers as corrections, as `run-questions` decided for its questions?

## Answers of the user, 2026-12-15
- **Kinds:** two, a choice to confirm and an action for the user. An explanation stays in the
  report and needs no answer.
- **Place:** one visible place in the UI, for now without a draft; the end report names the points
  too.
- **Who records:** the worker through an `oxo` command, before it reports its task as finished. Its
  brief demands it.
- **Waiting:** the run goes on and the point stays open. What blocks the run is asked as a question
  beforehand.
- **A "no":** starts nothing by itself. The user reads the points and creates work from them by
  hand. This replaces the fix round, bug or story the user had first agreed to the same day.
- **Coach:** reads nothing, because no answer is stored. This replaces the earlier yes of the same
  day.

Points of the case:

- Exit 1 of `oxo check` on an invalid `tests` value: confirmed by the user, it stays.
- The verifier derives the changed tests itself: dropped by the user, an explanation.
- `tests` unset in this repository: dropped by the user; `.oxolotl/oxolotl.json` sets it by now.

Next step: `run-questions/020-record-worker-points`, the only story the user takes over.

## Acceptance criteria
- [x] The story records the user's answer to each question above, with its date
  - evidence: section "Answers of the user, 2026-12-15"
- [x] The three points of the case are answered, and each answer is carried out or recorded as a work item
  - evidence: section "Points of the case": exit 1 confirmed, the other two dropped by the user; no work follows
- [x] `docs/domain-model.md` no longer sends decisions made during a run to `docs/adr/` and names the place the discussion chose
  - evidence: docs/domain-model.md, section "Decisions", last point
- [x] Each next step is a story or bug with criteria, or the story says why none is needed
  - evidence: run-questions/020-record-worker-points
- [x] `oxo check` passes
  - evidence: oxo check --json: no findings
