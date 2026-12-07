---
type: story
blocked_by: [evolution/060-canary]
review: required
built: b65e7a8c031f3e192aead1da3e1c5ea1b3d70cdd
verified: 94cbce102584b6e69b394c0869d22e84e3ba1a96 review
---
# The coach promotes candidates of agent, model or effort without the user on a hard measure

## Goal
For candidates that move hard measures alone, the coach improves the factory without the user:
it promotes a candidate that measures better, round by round, and shows the user one summary.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy, level 3). Waits for the canary
(`evolution/060-canary`), because a hard measure on real items needs it.

- Only candidates of `agent`, `model` or `effort`. Briefs, rules and how items are written stay
  at level 2: without a hard measure the factory drifts until nobody knows how it works.
- At most 10 iterations per session.

## Acceptance criteria
- [x] The operator sets the autonomy level at setup; level 2 stays the default; `oxo check` reports an unknown level
  - evidence: skills/setup/SKILL.md step 7 asks for autonomy 2 or 3 and removes the key for 2 or off (e93c1c4); parsedAutonomy reads a missing key as 2; test/logic/evolution.test.ts 'the setting autonomy', test/cli/check.test.ts 'reports an unknown autonomy level'
- [x] At level 3 the coach promotes a candidate of `agent`, `model` or `effort` that measures better on the canary, without asking the user
  - evidence: .oxolotl/evolution/coach.md section 6 step 3: a level-3 proposal (agent, model or effort of a non-verify step) is promoted without a question when its canary measures better; the level reaches the coach as last prompt line (test/logic/evolution.test.ts 'with autonomy %j tells the coach level %i', test/cli/evolve.test.ts)
- [x] A candidate of a brief, a rule or how items are written still waits for the user's answer at level 3
  - evidence: .oxolotl/evolution/coach.md section 6: every other proposal (brief, rule, principle, how items are written, context, gate, code, verify step) goes to the user as in section 4
- [x] The coach stops after the measures pass or after 10 iterations; each promoted version has a history line
  - evidence: .oxolotl/evolution/coach.md section 6 steps 3 and 4: history line per promoted version, series ends at target or tenth round; oxo check reports an eleventh round (test/logic/evolution.test.ts 'reports an eleventh round')
- [x] The user sees one summary with the measures of every round
  - evidence: .oxolotl/evolution/coach.md section 6 step 4: one summary with target and per round proposal, change, outcome and measures of both groups from rounds.md
- [x] `oxo check` and `npm run verify` pass
  - evidence: oxo check: No findings; npm run verify exit 0, 96 files, 1295 tests at e93c1c4
