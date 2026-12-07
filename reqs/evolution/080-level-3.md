---
type: story
blocked_by: [evolution/060-canary]
review: required
---
# The coach promotes candidates of agent, model or effort without the user on a hard measure

## Goal
For candidates that move hard measures alone, the coach improves the factory without the user:
it promotes a candidate that measures better, round by round, and shows the user one summary.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy, level 3). Waits for the canary
(`evolution/060-canary`), because a hard measure on real items needs it.

- Only candidates of `agent`, `model` or `effort`. Briefs, rules and how items are written stay
  at level 2: without a hard measure the factory drifts until nobody knows how it works.
- At most 10 iterations per session.

## Acceptance criteria
- [ ] The operator sets the autonomy level at setup; level 2 stays the default; `oxo check` reports an unknown level
- [ ] At level 3 the coach promotes a candidate of `agent`, `model` or `effort` that measures better on the canary, without asking the user
- [ ] A candidate of a brief, a rule or how items are written still waits for the user's answer at level 3
- [ ] The coach stops after the measures pass or after 10 iterations; each promoted version has a history line
- [ ] The user sees one summary with the measures of every round
- [ ] `oxo check` and `npm run verify` pass
