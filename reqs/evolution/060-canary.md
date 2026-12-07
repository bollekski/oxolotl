---
type: story
blocked_by: [evolution/050-candidate-measures]
review: required
---
# A share of real items runs with the candidate, and a regression ends it as rejected

## Goal
The canary measures a candidate on real work without a run of its own: a set share of the real
items of the candidate's step runs with the candidate in the same period as the rest with the live
step, so a growing code base cancels out. A regression beyond a bound ends the canary as
`rejected`.

## Context
Concept: `docs/evolution.md` (Measuring a candidate, Trigger and autonomy). Cut by
`evolution/050-candidate-measures`, whose proposals name the measure and the bound: gates green
at the first verify, fix rounds, findings, tokens and time, read from run reports and work store.

- Decided with the user on 2026-12-06: evolution starts no run of its own. Each canary item is
  built once.
- The inner loop (verify and the human merge) still guards every canary item.
- A candidate of a verify step never runs as canary: its verdicts would judge the items that
  measure it. The user decides it on the evidence of its proposal.
- Shadow beside or instead of canary is answered: no shadow. It builds every real item twice,
  the cost the user ruled out on 2026-12-06.
- Several proposals can wait at once; a canary belongs to one candidate.

## Acceptance criteria
- [ ] The coach's question on a candidate offers a canary beside promote, reject and a text; the proposal names the share and the regression bound; the user still decides with one answer
- [ ] While a canary runs, a run gives the candidate to the named share of the items of the candidate's step and the live step to the rest; the end report of each item names which one ran
- [ ] A candidate of a verify step never runs as canary, and `oxo check` reports a canary on one
- [ ] The coach compares canary and live items of the same period on the measures of the proposal; a regression beyond the bound ends the canary with a history line `rejected` and its measures, and removes candidate and proposal
- [ ] Without a regression, the coach asks the user once the share has run, with the measures of both groups
- [ ] `oxo check` and `npm run verify` pass
