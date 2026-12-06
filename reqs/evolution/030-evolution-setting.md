---
type: story
blocked_by: [evolution/010-retrospective-by-hand]
review: required
built: b1e8b75b5bd6a9dfc36c2512a6fa117dc199fb2e
verified: d6bd3633db5407f52c2caf68133f9553a2e634a7 review
---
# The operator sets whether and when a project evolves, and the trigger starts a coach session

## Goal
At setup the operator asks the user whether the factory should evolve and when, and stores the
answer as the setting `evolution`. The setting takes effect: with `after-run` a merged run starts
a coach session, with `threshold` a pattern in N items does, with `on-demand` the user starts it
from oxolotl.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy). The session runs the brief
`.oxolotl/evolution/coach.md` through the runner.

- Values: `off` (default), `on-demand`, `after-run`, `threshold` with a number of items.
- The trigger is separate from the autonomy level; level 2 is the default.

## Acceptance criteria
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

## Not part of it
- Showing or changing the setting in the editor's Settings.
