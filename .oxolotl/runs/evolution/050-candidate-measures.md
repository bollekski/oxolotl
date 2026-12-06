# Run report of evolution/050-candidate-measures

<!-- end-report:start -->
## End report

The coach measures its candidate on cost and on real runs, and the measures cut the next stories

- Run: run_a129d2518f4e
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The coach reads tokens, cost and duration per step and per agent, model and effort for every item in range
  - evidence: coach.md section 1 reads each task line of the end report (step, role, agent, model, effort, tokens, cost, duration) and tables per step and per agent, model and effort; reviewed at 1d7a94d
- [x] The proposal names the trend of cost and duration of the step it changes
  - evidence: coach.md section 3: each proposal holds the trend of cost and duration per item of the step it changes, week by week; reviewed at 1d7a94d
- [x] The proposal names repeated work it found, with the count per item
  - evidence: coach.md section 1 counts repeated tool calls per item; section 3 names them per proposal with count per item or 'none found'; reviewed at 1d7a94d
- [x] The coach starts no run of its own; each proposal names the measure a canary compares, its value today and the bound of a regression
  - evidence: coach.md section 3 'Start no run, build no item again and run no verify of your own' and the measure with today's value and regression bound; docs/evolution.md 'Measuring a candidate'
- [x] A proposal of another lever than a step file names the lever, the file and the change; promote applies it, or adds a story or bug for code
  - evidence: coach.md sections 3 and 4: another lever names lever, file and change; promote applies it or adds a story or bug with oxo add; docs/evolution.md 'Candidate and history'
- [x] Several proposals that can be judged on their own wait at once under `.oxolotl/evolution/proposals/`; `oxo check` reports a candidate without the proposal named after its step
  - evidence: src/data/project-settings.json/evolution.ts lists proposals/; src/logic/evolution/index.ts missingProposal per candidate; test/logic/evolution.test.ts 'accepts candidates of several steps' and 'reports a candidate without the proposal named after its step'; docs/cli-json.md
- [x] The user decides each proposal with one answer
  - evidence: coach.md section 4: one question per proposal with promote, reject or a text, one history line per proposal
- [x] Each next step of the context is a story under `reqs/evolution/` with criteria and `blocked_by`, or a line in `docs/evolution.md` that says why it is not needed; the question shadow or canary is answered in the canary story or left open there by name
  - evidence: reqs/evolution/060-canary (shadow answered: no shadow), 080-level-3 (blocked_by 060), 090-step-writes (blocked_by 080); docs/evolution.md 'Next steps' records replay set and verifier key as not needed; feature reqs/evolution.md updated with the decision of 2026-12-06
- [x] `oxo check` and `npm run verify` pass
  - evidence: oxo check: no findings; npm run verify exit 0, 96 files, 1246 tests at 1d7a94d

### Tasks

- task_6c86d87e9cb4 evolution/050-candidate-measures claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 100 tokens | Output: 53737 tokens | Cache: 5494940 tokens | Cost: 3.41545 USD | Duration: 3618716 ms
- task_016685eda13e evolution/050-candidate-measures review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 26 tokens | Output: 5281 tokens | Cache: 786062 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 192663 ms
<!-- end-report:end -->
