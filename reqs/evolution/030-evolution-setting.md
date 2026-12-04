---
type: story
---
# The operator sets whether and when a project evolves

## Goal
At setup the operator asks the user whether the factory should evolve and when, and stores the
answer as the setting `evolution`.

## Context
Concept: `docs/evolution.md` (Trigger and autonomy).

- Values: `off` (default), `on-demand`, `after-run`, `threshold` with a number of items.
- The trigger is separate from the autonomy level; level 2 is the default.

## Acceptance criteria
- [ ] The project settings accept `evolution` with the four values and a number for `threshold`; a missing setting reads as `off`
- [ ] `oxo check` reports an unknown value or `threshold` without a number
- [ ] The setup of the factory asks the question and writes the answer
- [ ] `docs/cli-json.md` names the setting
- [ ] `npm run verify` passes

## Not part of it
- Showing or changing the setting in the editor's Settings.
- Starting the coach on a trigger (`evolution/040-triggers`).
