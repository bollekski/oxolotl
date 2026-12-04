---
type: story
blocked_by: [run-report, evolution/010-retrospective-by-hand]
---
# The retrospective reads cost and duration per step

## Goal
The coach ranks patterns also by cost: tokens, cost and duration per step, agent, model and effort
over the weeks, and repeated work such as the same command in every build.

## Context
Concept: `docs/evolution.md` (Retrospective). Waits for the run reports of the feature
`run-report`. Repeated work comes from the tool calls the host reports per agent.

## Acceptance criteria
- [ ] The coach reads tokens, cost and duration per step and per agent, model and effort for every item in range
- [ ] The proposal names the trend of cost and duration of the step it changes
- [ ] The proposal names repeated work it found, with the count per item
- [ ] `npm run verify` passes
