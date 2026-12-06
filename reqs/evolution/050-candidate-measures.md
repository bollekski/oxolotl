---
type: story
blocked_by: [run-report, evolution/010-retrospective-by-hand]
review: required
---
# The coach measures its candidate on cost and on real runs, and the measures cut the next stories

## Goal
Before the user decides, the coach backs each proposal with what the runs left behind, at no cost
of its own. It ranks patterns also by cost: tokens, cost and duration per step, agent, model and
effort over the weeks, and repeated work such as the same command in every build. Each proposal
names the measure a canary on real runs would compare. What these measures need decides how
evolution goes on; this story cuts the next stories of the feature from them.

## Context
Concept: `docs/evolution.md` (Retrospective, Measuring a candidate, Trigger and autonomy, Rights).
Waits for the run reports of the feature `run-report`. Repeated work comes from the tool calls the
host reports per agent.

Decided with the user on 2026-12-06, after the first build of this story wrote targeted cases:

- Evolution starts no run of its own. Running items again with the live step and with the
  candidate, to change one line of a Markdown file, costs more than it can earn, now and once
  evolution is built out. Targeted cases, replay set, shadow and verifier key are dropped for it.
- A proposal can concern other levers than a step file: rules, principles, skills, context, gates
  and code. The coach names the lever and the change; code becomes a proposed story or bug.
- The coach can hand over several proposals at once when each can be judged on its own. The
  user answers each with one answer.

The next steps of the concept, each cut by this story or recorded as not needed, with its reason:

- Canary: a set share of real items runs with the candidate in the same period as the live step;
  a regression beyond a bound ends it as `rejected`; a verify-step candidate never runs as canary.
  The question shadow or canary is answered there.
- Replay set: finished items rebuilt from the parent of `built` with hidden tests.
- Verifier key: a plant step puts one defect into an accepted build, and verify is scored on it.
- Level 3: for candidates of `agent`, `model` or `effort` the coach promotes on a hard measure
  without the user, at most 10 iterations. Waits for the canary.
- Step writes: a step file declares `writes: none` or globs and the runner enforces it. Finding of
  2026-12-04 in `docs/orca-facts.md` ("Rights of a started agent"): the first runner enforces globs
  for no agent; measure again before cutting. Waits for level 3.

## Acceptance criteria
- [ ] The coach reads tokens, cost and duration per step and per agent, model and effort for every item in range
- [ ] The proposal names the trend of cost and duration of the step it changes
- [ ] The proposal names repeated work it found, with the count per item
- [ ] The coach starts no run of its own; each proposal names the measure a canary compares, its value today and the bound of a regression
- [ ] A proposal of another lever than a step file names the lever, the file and the change; promote applies it, or adds a story or bug for code
- [ ] Several proposals that can be judged on their own wait at once under `.oxolotl/evolution/proposals/`; `oxo check` reports a candidate without the proposal named after its step
- [ ] The user decides each proposal with one answer
- [ ] Each next step of the context is a story under `reqs/evolution/` with criteria and `blocked_by`, or a line in `docs/evolution.md` that says why it is not needed; the question shadow or canary is answered in the canary story or left open there by name
- [ ] `oxo check` and `npm run verify` pass
