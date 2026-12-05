---
type: story
blocked_by: [evolution/020-candidate-gate, evolution/050-step-measures]
---
# A candidate runs on a share of real runs

## Goal
A promoted-looking candidate proves itself on real work in the same period as the live step,
which separates its effect from the growing code base.

## Context
Concept: `docs/evolution.md` (Measuring a candidate).

- Open, decided after this story: shadow beside or instead of canary. In a shadow, live step and
  candidate both work the same item and only the live result counts; the pair cancels the noise
  between items at the cost of a second build per item.

## Acceptance criteria
- [ ] While a canary runs, a set share of items runs with the candidate, the rest with the live step
- [ ] The run report of each item names whether it ran live or as canary
- [ ] A regression beyond a set bound ends the canary and records `rejected` with the measures in the history
- [ ] A candidate of a verify step never runs as canary
- [ ] After the set number of items the user sees both measures and decides with one answer
- [ ] `npm run verify` passes
