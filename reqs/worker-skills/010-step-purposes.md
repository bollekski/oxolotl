---
type: story
disposition: ready-for-agent
review: required
---
# A step starts the skill of the purpose it names

## Goal
A pipeline can give each step its own skill: a review step starts a review skill, a verify step a check skill, a fix step a fix skill, each swapped through the mapping.

## Context
`src/logic/pipeline/brief.ts` picks `skills.verify` for a verify step and the item's effective skill for every other step, so `skills.fix` is never started and a review step shares the skill of `verify`. Step files are read in `src/data/project-settings.json/step.ts`. `oxo check` checks the run purposes for closed skills over all pipeline agents (`src/host/cli/main.ts`, `checkSettings`; `src/host/project-skills/locked.ts`) but never reports a skill that is missing. The review of 2026-12-05 adds a check for missing skills over all pipeline agents; this story narrows it to the agents of the steps that start the purpose.

Feature: `worker-skills`. Fits one session: one step field, the brief choice, one new purpose and the check by step agent.

## Acceptance criteria
- [ ] A step file with `purpose: review` whose project maps `review` gets a brief that starts with the invocation of that skill in the step agent's syntax
- [ ] A step file without `purpose` keeps today's choice by kind, except a fix step: its brief starts with the item's own `skill` when the item has one, else with `skills.fix`, else with no skill
- [ ] A build or fix step with `purpose` set to another purpose still starts the item's own `skill` when the item has one
- [ ] A step file with an unknown `purpose` fails `oxo check` with the file, the value and the known purposes
- [ ] `oxo init --map review=<skill>` is accepted, and `docs/domain-model.md` (ProjectContext) and `docs/components.md` describe `purpose` and the choice by kind
- [ ] `oxo check` reports a mapped skill that an agent of a step starting that purpose cannot find as a warning naming purpose, skill and agent, as it does for a skill closed to model invocation; an agent whose steps never start the purpose is not checked
- [ ] The starter step `verify` and this repo's `.oxolotl/steps/review.md` name their purpose
- [ ] `npm run verify` passes
