---
type: story
blocked_by: [run-report, evolution/010-retrospective-by-hand]
review: required
---
# The coach measures its candidate on cost and on small cases, and the measures cut the next stories

## Goal
Before the user decides, the coach measures its candidate cheaply. It ranks patterns also by cost:
tokens, cost and duration per step, agent, model and effort over the weeks, and repeated work such
as the same command in every build. It runs a few small cases that trigger the pattern, once with
the live step and once with the candidate. What these measures show decides how evolution goes on;
this story cuts the next stories of the feature from them.

## Context
Concept: `docs/evolution.md` (Retrospective, Measuring a candidate, Trigger and autonomy, Rights).
Waits for the run reports of the feature `run-report`. Repeated work comes from the tool calls the
host reports per agent.

- A case is a start commit and a short item; it lives under `.oxolotl/evolution/cases/` and stays
  for later candidates.
- Each run uses a throwaway worktree.

The next steps of the concept, each cut by this story or recorded as not needed, with its reason:

- Canary: a set share of real items runs with the candidate in the same period as the live step;
  a regression beyond a bound ends it as `rejected`; a verify-step candidate never runs as canary.
  Open: shadow beside or instead of canary. In a shadow, live step and candidate both work the
  same item and only the live result counts; the pair cancels the noise between items at the cost
  of a second build per item.
- Replay set: finished items rebuilt from the parent of `built` with the tests of their accepted
  result hidden, then run; the share green is the measure. Rows reference item, start and accepted
  commit; the test globs come from the setting `tests` (`evolution/015-changed-tests`). Needed only
  when the cases did not separate live step and candidate.
- Verifier key: a plant step puts exactly one defect of one kind (unmet criterion, breach of a
  rule, missing test, missing error path) into an accepted build; a verify step run on the key
  reports "<n> of <m> found" and changes no file of it. Measures a candidate of a verify step.
- Level 3: for candidates of `agent`, `model` or `effort` the coach promotes on a hard measure
  without the user, at most 10 iterations, and shows one summary of every round. Briefs, rules and
  how items are written stay at level 2. Waits for the canary.
- Step writes: a step file declares `writes: none` or globs and the runner enforces it, so an
  unattended coach cannot touch its measure; the runner refuses a step whose `writes` its agent
  cannot enforce. Finding of 2026-12-04 in `docs/orca-facts.md` ("Rights of a started agent"):
  the first runner enforces globs for no agent; measure again before cutting. Waits for level 3.

## Acceptance criteria
- [ ] The coach reads tokens, cost and duration per step and per agent, model and effort for every item in range
- [ ] The proposal names the trend of cost and duration of the step it changes
- [ ] The proposal names repeated work it found, with the count per item
- [ ] The coach writes at least two cases for its pattern
- [ ] Each case runs with the live step and with the candidate in a throwaway worktree, and the worktrees are gone afterwards
- [ ] The proposal shows both measures per case: gates green at the first verify, fix rounds, findings, tokens and time
- [ ] The user still decides with one answer
- [ ] Each next step of the context is a story under `reqs/evolution/` with criteria and `blocked_by`, or a line in `docs/evolution.md` that says why it is not needed; the question shadow or canary is answered in the canary story or left open there by name
- [ ] `oxo check` and `npm run verify` pass
