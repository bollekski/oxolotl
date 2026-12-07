# Run report of evolution/060-canary

<!-- end-report:start -->
## End report

A share of real items runs with the candidate, and a regression ends it as rejected

- Run: run_fdec36592533
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Tasks

- task_a6084acefcb5 evolution/060-canary claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 106 tokens | Output: 47583 tokens | Cache: 7181325 tokens | Cost: 3.7859925 USD | Duration: 678210 ms
- task_fc16bd1b15ba evolution/060-canary review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 9080 tokens | Cache: 727939 tokens | Cost: 0.7875666 USD | Duration: 264371 ms
- task_5ded6f69602d evolution/060-canary fix (completed) | Step: fix | Role: nicht verfügbar (step is missing from the pipeline) | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 40 tokens | Output: 22327 tokens | Cache: 1900340 tokens | Cost: 1.7910388 USD | Duration: 329322 ms
- task_1e5c3c2fe6ba evolution/060-canary review 2 (completed) | Step: review 2 | Role: nicht verfügbar (step is missing from the pipeline) | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 30 tokens | Output: 9426 tokens | Cache: 897072 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 283311 ms
<!-- end-report:end -->
