---
type: story
blocked_by: [evolution/050-candidate-measures]
review: required
built: 6eaa90ff43ee40b2e8e1b7b9a8ed0f3ac9cfc8da
verified: c20200ceaaa44682eddc05e963fa2bfad13e2916 review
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
  - evidence: .oxolotl/evolution/coach.md sections 3 and 4: proposal frontmatter share, items, bound; question offers promote, reject, canary (proposal with share), text, one answer; check reports a canary without share, items or bound (test/logic/evolution.test.ts 'reports %o, and no run takes it') at 4f2abf6
- [x] While a canary runs, a run gives the candidate to the named share of the items of the candidate's step and the live step to the rest; the end report of each item names which one ran
  - evidence: src/logic/pipeline/canary.ts withCanary, canaryTaskOf, canaryLines; start.ts and advance.ts record each task's version in the run record, end-report.ts names candidate/live/mixed/unknown; test/logic/run-start.test.ts, run-advance.test.ts, run-defer.test.ts, test/data/run-checkouts.test.ts at 4f2abf6
- [x] A candidate of a verify step never runs as canary, and `oxo check` reports a canary on one
  - evidence: src/logic/evolution/canary.ts canaryFindings and canaryOf, src/logic/evolution/index.ts canariesOf skip verify; test/logic/evolution.test.ts 'never runs on a verify step, and check reports it', test/cli/check.test.ts 'reports a canary of a verify step' at 4f2abf6
- [x] The coach compares canary and live items of the same period on the measures of the proposal; a regression beyond the bound ends the canary with a history line `rejected` and its measures, and removes candidate and proposal
  - evidence: coach.md section 5 steps 1-3: both groups of the period on the proposal's measures, beyond bound history line rejected with measures, remove candidate and proposal; afterMerge starts the coach while a canary runs (test/logic/evolution.test.ts) at 4f2abf6
- [x] Without a regression, the coach asks the user once the share has run, with the measures of both groups
  - evidence: coach.md section 5 step 3: once items candidate items ran without regression, ask once with the measures of both groups at 4f2abf6
- [x] `oxo check` and `npm run verify` pass
  - evidence: oxo check: No findings; npm run verify exit 0, 96 files, 1273 tests at 4f2abf6
