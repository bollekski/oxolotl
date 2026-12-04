---
type: story
blocked_by: [evolution/070-canary]
---
# The coach promotes on a hard measure without the user

## Goal
For candidates of `agent`, `model` or `effort` the coach loops on its own: it promotes a
candidate that measures better, stops when the measures pass or after at most 10 iterations, and
shows the user the measures of every round.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy). Briefs, rules and how items are written
stay at level 2.

## Acceptance criteria
- [ ] Level 3 applies only to candidates that change `agent`, `model` or `effort`
- [ ] A candidate that measures better on every hard measure is promoted and recorded in the history
- [ ] The loop stops when the measures pass or after 10 iterations
- [ ] The user sees one summary with the measures of every round
- [ ] `npm run verify` passes
