---
type: story
blocked_by: [evolution/050-candidate-measures]
review: required
built: ed88702063b1b2129fa943721cf180b36e734b72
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
- [x] The coach's question on a candidate offers a canary beside promote, reject and a text; the proposal names the share and the regression bound; the user still decides with one answer
  - evidence: .oxolotl/evolution/coach.md sections 3 and 4: proposal frontmatter share, items, bound; question offers promote, reject, canary, text, one answer at ed88702
- [x] While a canary runs, a run gives the candidate to the named share of the items of the candidate's step and the live step to the rest; the end report of each item names which one ran
  - evidence: src/logic/pipeline/canary.ts withCanary in start.ts and advance.ts, canaryLines in end-report.ts; test/logic/run-start.test.ts 'run start with a canary', run-advance.test.ts fix round share 2/4, run-defer.test.ts 'names per canary ... whether the candidate or the live step ran' at ed88702
- [x] A candidate of a verify step never runs as canary, and `oxo check` reports a canary on one
  - evidence: src/logic/evolution/canary.ts canaryFindings and canariesOf skip verify; test/logic/evolution.test.ts 'never runs on a verify step, and check reports it', run-start.test.ts 'never runs the candidate of a verify step', test/cli/check.test.ts 'reports a canary of a verify step' at ed88702
- [x] The coach compares canary and live items of the same period on the measures of the proposal; a regression beyond the bound ends the canary with a history line `rejected` and its measures, and removes candidate and proposal
  - evidence: coach.md section 5 step 3: compare both groups of the period on the proposal's measures, beyond bound history line rejected with measures, remove candidate and proposal; end report line 'Canary of <step> since <date>' gives the groups; afterMerge starts the coach while a canary runs (evolution.test.ts) at ed88702
- [x] Without a regression, the coach asks the user once the share has run, with the measures of both groups
  - evidence: coach.md section 5 step 3: once items candidate items ran without regression, ask once with the measures of both groups at ed88702
- [x] `oxo check` and `npm run verify` pass
  - evidence: oxo check: no findings; npm run verify exit 0, 96 files, 1265 tests at ed88702
