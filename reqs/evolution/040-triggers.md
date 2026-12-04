---
type: story
blocked_by: [evolution/010-retrospective-by-hand, evolution/030-evolution-setting]
---
# The trigger starts a coach session

## Goal
With `after-run` a merged run starts a coach session, with `threshold` a pattern in N items does,
with `on-demand` the user starts it from oxolotl.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy). The session runs the brief
`.oxolotl/evolution/coach.md` through the runner.

## Acceptance criteria
- [ ] With `on-demand` the user starts a coach session from oxolotl
- [ ] With `after-run` the merge of a run starts one coach session
- [ ] With `threshold` a coach session starts when a finding recurs in N finished items
- [ ] With `off` nothing starts a coach session
- [ ] A coach session never starts while a candidate waits for the user's answer
- [ ] `npm run verify` passes
