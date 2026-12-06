# Run report of evolution/030-evolution-setting

<!-- end-report:start -->
## End report

The operator sets whether and when a project evolves, and the trigger starts a coach session

- Run: run_a129d2518f4e
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The project settings accept `evolution` with the four values and a number for `threshold`; a missing setting reads as `off`
  - evidence: verified at b1e8b75: parsedTrigger reads a missing key as off and accepts off/on-demand/after-run/{threshold:N>=1}; test/logic/evolution.test.ts and test/data/project-settings.test.ts 'the setting evolution' pass
- [x] `oxo check` reports an unknown value or `threshold` without a number
  - evidence: settingFindings reports unknown-evolution and evolution-threshold-without-number (also for "threshold" as a string); test/cli/check.test.ts 'check with the setting evolution' passes
- [x] The setup of the factory asks the question and writes the answer
  - evidence: skills/setup/SKILL.md step 7 offers the four values, recommends one, waits, writes evolution into .oxolotl/oxolotl.json keeping other keys, runs oxo check
- [x] `docs/cli-json.md` names the setting
  - evidence: docs/cli-json.md check section names evolution and both rules; section evolve; coach field of run merge and run advance
- [x] With `on-demand` the user starts a coach session from oxolotl
  - evidence: oxo evolve calls Evolution.startCoach, which launches .oxolotl/evolution/coach.md through runner.launchAgent; test/cli/evolve.test.ts 'starts a coach session with on-demand' passes
- [x] With `after-run` the merge of a run starts one coach session
  - evidence: mergeRun and mergeAfterVerification call evolutionAt(run.checkout).afterMerge() once after a clean merge; test/logic/evolution.test.ts 'starts one session with after-run', run-merge and run-merge-gate tests pass
- [x] With `threshold` a coach session starts when a finding recurs in N finished items
  - evidence: per the user's option A, afterMerge counts verified items not ancestors of the last commit of history.md and starts at N; test/logic/evolution.test.ts 'with a threshold, items %s' passes
- [x] With `off` nothing starts a coach session
  - evidence: dueAfterMerge returns false for off; startCoach throws EvolutionError for off; test/cli/evolve.test.ts 'starts nothing with off' passes
- [x] A coach session never starts while a candidate waits for the user's answer
  - evidence: pendingAnswerOf runs before every launch in startCoach and afterMerge; test/logic/evolution.test.ts 'starts none while a candidate waits' passes
- [x] `npm run verify` passes
  - evidence: npm run verify on the working tree at 354c307: 96 files, 1246 tests passed, typecheck and lint clean

### Tasks

- task_3add8d703b93 evolution/030-evolution-setting claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 130 tokens | Output: 52566 tokens | Cache: 9791709 tokens | Cost: 4.6586928 USD | Duration: 760385 ms
- task_7da0f39f9230 evolution/030-evolution-setting review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 14 tokens | Output: 4748 tokens | Cache: 337828 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 138769 ms
<!-- end-report:end -->
