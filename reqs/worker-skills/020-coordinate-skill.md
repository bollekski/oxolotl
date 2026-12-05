---
type: story
blocked_by: [worker-skills/010-step-purposes]
disposition: ready-for-agent
---
# The coordinator starts the skill mapped to coordinate

## Goal
The user swaps how a run is coordinated, for example a skill that reports progress or asks questions in a fixed form, without editing oxolotl's coordinator brief.

## Context
`src/logic/pipeline/coordinator-brief.ts` renders the coordinator's brief; the runner formats skill invocations per agent (`Runner.skillInvocation`). The pipeline names the coordinator's agent. Step briefs already start with a skill invocation when one applies (`src/logic/pipeline/brief.ts`).

Feature: `worker-skills`. Fits one session: one purpose, one brief and its check.

## Acceptance criteria
- [ ] With `skills.coordinate` mapped, the coordinator brief of a started run starts with that skill's invocation in the coordinator agent's syntax, followed by today's brief
- [ ] Without `skills.coordinate` the coordinator brief is unchanged
- [ ] `oxo check` checks the `coordinate` skill against the coordinator agents of the pipelines, as for step purposes
- [ ] `npm run verify` passes
