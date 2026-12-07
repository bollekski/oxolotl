---
type: story
blocked_by: [evolution/080-level-3]
review: required
---
# A step declares what it may write, and the runner enforces it

## Goal
An unattended coach cannot touch its measure: a step file declares `writes: none` or the globs
its agent may write, and the runner enforces it.

## Context
Concept: `docs/evolution.md` (Rights). Waits for level 3 (`evolution/080-level-3`), the first
coach that runs unattended. Finding of 2026-12-04 in `docs/orca-facts.md` ("Rights of a started
agent"): the first runner enforces globs for no agent and `writes: none` only for some. Measure
again before building.

## Acceptance criteria
- [ ] The rights the first runner can enforce per agent are measured again and recorded with version and date in its facts file
- [ ] A step file accepts `writes: none` or a list of globs; `oxo check` reports another value
- [ ] The runner starts a step with the rights its `writes` declares, and refuses a step whose `writes` its agent cannot enforce, naming the step, the agent and the next step
- [ ] At level 3 the coach runs with writes limited to `.oxolotl/evolution/` and the live step it promotes
- [ ] `oxo check` and `npm run verify` pass
