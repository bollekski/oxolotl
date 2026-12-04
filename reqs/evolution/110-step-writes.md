---
type: story
blocked_by: [evolution/100-level-3]
---
# The runner enforces what a step may write

## Goal
A step file declares `writes: none` or globs, and the runner enforces it for the agent it starts,
so an unattended coach cannot touch its measure.

## Context
Concept: `docs/evolution.md` (Rights). Finding of 2026-12-04 in `docs/orca-facts.md`,
"Rights of a started agent": the first runner can append flags per agent at launch and deny file
tools for one agent, but enforces globs for none; a verify step today writes its verdict and
commits. Measure again before cutting the criteria.

## Acceptance criteria
- [ ] A step without `writes` keeps today's behavior
- [ ] The runner refuses to start a step whose `writes` its agent cannot enforce, and names why
- [ ] A coach step with `writes: [.oxolotl/evolution/**]` fails to write a live step in a live check
- [ ] `npm run verify` passes
