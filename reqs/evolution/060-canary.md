---
type: story
blocked_by: [evolution/050-candidate-measures]
---
# A share of real items runs with the candidate, and a regression ends it as rejected

## Goal
Targeted cases measure a candidate on a few small items. The canary measures it on real work: a
set share of the real items of the candidate's step runs with the candidate in the same period as
the rest with the live step, so a growing code base cancels out. A regression beyond a bound ends
the canary as `rejected`.

## Context
Concept: `docs/evolution.md` (Measuring a candidate, Trigger and autonomy). Cut by
`evolution/050-candidate-measures`, whose cases and measures this story reuses: gates green at
the first verify, fix rounds, findings, tokens and time.

- The inner loop (verify and the human merge) still guards every canary item.
- A candidate of a verify step never runs as canary: its verdicts would judge the items they
  measure. It is measured on the verifier key (`evolution/070-verifier-key`).
- Open question, left open here by name: **shadow beside or instead of canary.** In a shadow, live
  step and candidate both work the same real item and only the live result counts; the pair cancels
  the noise between items at the cost of a second build per item. Decide it once a canary has run
  and its noise is known.

## Acceptance criteria
- [ ] The coach's question offers a canary beside promote, reject and a text; the proposal names the share and the regression bound; the user still decides with one answer
- [ ] While a canary runs, a run gives the candidate to the named share of the items of the candidate's step and the live step to the rest; the end report of each item names which one ran
- [ ] A candidate of a verify step never runs as canary, and `oxo check` reports a canary on one
- [ ] The coach compares canary and live items of the same period with the measures of the cases; a regression beyond the bound ends the canary with a history line `rejected` and its measures, and removes candidate and proposal
- [ ] Without a regression, the coach asks the user once the share has run, with the measures of both groups
- [ ] `oxo check` and `npm run verify` pass
