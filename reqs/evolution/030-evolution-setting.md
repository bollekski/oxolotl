---
type: story
blocked_by: [evolution/010-retrospective-by-hand]
review: required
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
- [ ] The project settings accept `evolution` with the four values and a number for `threshold`; a missing setting reads as `off`
- [ ] `oxo check` reports an unknown value or `threshold` without a number
- [ ] The setup of the factory asks the question and writes the answer
- [ ] `docs/cli-json.md` names the setting
- [ ] With `on-demand` the user starts a coach session from oxolotl
- [ ] With `after-run` the merge of a run starts one coach session
- [ ] With `threshold` a coach session starts when a finding recurs in N finished items
- [ ] With `off` nothing starts a coach session
- [ ] A coach session never starts while a candidate waits for the user's answer
- [ ] `npm run verify` passes

## Not part of it
- Showing or changing the setting in the editor's Settings.
