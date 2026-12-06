---
type: story
blocked_by: [evolution/010-retrospective-by-hand]
review: required
built: b1e8b75b5bd6a9dfc36c2512a6fa117dc199fb2e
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
  - evidence: src/logic/evolution/index.ts parsedTrigger (missing reads off); src/data/project-settings.json/index.ts evolutionSetting; test/logic/evolution.test.ts 'the setting evolution' accepts; test/data/project-settings.test.ts 'the setting evolution'
- [x] `oxo check` reports an unknown value or `threshold` without a number
  - evidence: src/logic/evolution/index.ts settingFindings, rules unknown-evolution and evolution-threshold-without-number; test/logic/evolution.test.ts 'reports %j as %s'; test/cli/check.test.ts 'check with the setting evolution'
- [x] The setup of the factory asks the question and writes the answer
  - evidence: skills/setup/SKILL.md step 7 asks whether and when the factory evolves, recommends, waits, writes evolution into .oxolotl/oxolotl.json and runs oxo check
- [x] `docs/cli-json.md` names the setting
  - evidence: docs/cli-json.md check section names evolution and its two rules; new section evolve; coach field in run merge and run advance
- [x] With `on-demand` the user starts a coach session from oxolotl
  - evidence: oxo evolve (src/host/cli/main.ts, Evolution.startCoach) launches the coach brief through the runner; test/cli/evolve.test.ts 'starts a coach session with on-demand'; test/logic/evolution.test.ts 'a coach session the user starts'
- [x] With `after-run` the merge of a run starts one coach session
  - evidence: src/logic/pipeline/merge.ts and auto-merge.ts call Evolution.afterMerge; test/logic/evolution.test.ts 'starts one session with after-run'; test/logic/run-merge.test.ts and run-merge-gate.test.ts pass the coach outcome and ask once in the base checkout
- [x] With `threshold` a coach session starts when a finding recurs in N finished items
  - evidence: Per the user's answer (option A): afterMerge counts items verified after the last commit of history.md (RunCheckouts.lastCommitOf/isAncestor) and starts at N; test/logic/evolution.test.ts 'with a threshold, items %s'; test/data/run-checkouts.test.ts 'the history of a file'
- [x] With `off` nothing starts a coach session
  - evidence: test/logic/evolution.test.ts: afterMerge with missing/off is not-due without launch; startCoach refused with off; test/cli/evolve.test.ts 'starts nothing with off'
- [x] A coach session never starts while a candidate waits for the user's answer
  - evidence: pendingAnswerOf in src/logic/evolution/index.ts; test/logic/evolution.test.ts 'starts none while a candidate waits' (answer-pending) and startCoach refused for a waiting candidate or proposal
- [x] `npm run verify` passes
  - evidence: npm run verify on b3f260a's tree: 96 files, 1246 tests passed, typecheck and lint clean

## Not part of it
- Showing or changing the setting in the editor's Settings.
