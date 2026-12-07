---
type: feature
refs: [docs/evolution.md]
first_delivered: true
---
# Evolution: a coach improves the user's own factory from its runs

## Goal
oxolotl offers evolution, with which a user continuously improves their own factory: the step
briefs, rules, pipeline settings, gates and the way items are written. A coach reads what the
runs left behind, finds a pattern, proposes one change at a time as a candidate, measures it
cheaply, and the user promotes or rejects it with one answer. oxolotl is built with itself, so
oxolotl's own factory is the first that evolves.

## Context
Concept: `docs/evolution.md`. Decided with the user on 2026-12-04:

- The term is evolution: setting `evolution`, folder `.oxolotl/evolution/`. The coach is the role.
- The first retrospective reads the work store and its history; run reports are not merged.
- A candidate is one changed step file at `.oxolotl/evolution/steps/<step>.md`; decisions go to
  `.oxolotl/evolution/history.md`.
- The operator fixes the trigger at setup: `off`, `on-demand`, `after-run` or `threshold`.
- Measuring goes cheap first: targeted cases, then a canary on real runs; a replay set with hidden
  tests only when cases measure too weakly. Hidden tests come from the project's test globs.
- The verifier key comes from agents planting one defect per build; no tool of the project is
  assumed.
- Rights are checked by a candidate gate on the diff; the step field `writes` was dropped on
  2026-12-07 (`evolution/090-step-writes`, wontfix): the coach's brief draws the line for every
  agent.

Decided with the user on 2026-12-05, from the second source of the concept:

- oxolotl has three loops: inner (build, verify, fix), outer (merge, live check, bugs after
  merge) and memory; evolution is the memory loop.
- Corrections by people rank first in the retrospective: overrules, escaped bugs, answers against
  the recommendation, hand changes to steps and rules. The coach traces a bug's origin item
  itself; the user need not know it.
- The coach's question goes through the channel of feature `run-questions`, with a
  recommendation and the options promote, reject or a text that revises the candidate.
- The existing tests a build changed or removed are computed and judged by verify
  (`evolution/015-changed-tests`).
- Shadow stays an open question for after the canary.

Decided with the user on 2026-12-06, in `evolution/050-candidate-measures`; it replaces the
decisions above on measuring, the verifier key and shadow:

- Evolution starts no run of its own. The proposal backs the change with the evidence the runs
  left behind; a canary on real items measures it. Targeted cases, replay set, verifier key and
  shadow are not built, each for its cost.
- A proposal can change another lever than a step file: a rule, a principle, a skill, context, a
  gate or code, the last as a story or bug. Several proposals that can be judged on their own wait
  at once under `.oxolotl/evolution/proposals/`; the user answers each once.
