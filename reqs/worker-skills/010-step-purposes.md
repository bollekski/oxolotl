---
type: story
disposition: ready-for-agent
review: required
built: 31b659e23ba590ac21794534e400fd3ff9530b6c
---
# A step starts the skill of the purpose it names

## Goal
A pipeline can give each step its own skill: a review step starts a review skill, a verify step a check skill, a fix step a fix skill, each swapped through the mapping.

## Context
`src/logic/pipeline/brief.ts` picks `skills.verify` for a verify step and the item's effective skill for every other step, so `skills.fix` is never started and a review step shares the skill of `verify`. Step files are read in `src/data/project-settings.json/step.ts`. `oxo check` checks the run purposes for closed skills over all pipeline agents (`src/host/cli/main.ts`, `checkSettings`; `src/host/project-skills/locked.ts`) but never reports a skill that is missing. The review of 2026-12-05 adds a check for missing skills over all pipeline agents; this story narrows it to the agents of the steps that start the purpose.

Feature: `worker-skills`. Fits one session: one step field, the brief choice, one new purpose and the check by step agent.

## Acceptance criteria
- [x] A step file with `purpose: review` whose project maps `review` gets a brief that starts with the invocation of that skill in the step agent's syntax
  - evidence: test/logic/run-start.test.ts 'starts the brief of a verify with purpose review with /code-review' (briefOf with the runner's skill invocation); fixture review.md reads purpose review in test/data/project-settings.test.ts
- [x] A step file without `purpose` keeps today's choice by kind, except a fix step: its brief starts with the item's own `skill` when the item has one, else with `skills.fix`, else with no skill
  - evidence: test/logic/run-start.test.ts rows 'build/verify/fix without purpose' and 'starts the brief of a fix step without purpose with no skill...'; test/logic/run-advance.test.ts 'uses the fix mapping for a fix'
- [x] A build or fix step with `purpose` set to another purpose still starts the item's own `skill` when the item has one
  - evidence: test/logic/run-start.test.ts rows 'build with purpose review' and 'fix with purpose review' with item skill tdd start /tdd
- [x] A step file with an unknown `purpose` fails `oxo check` with the file, the value and the known purposes
  - evidence: test/cli/check.test.ts 'fails on a step file with an unknown purpose, naming the file, the value and the known purposes' (exit 1); test/data/project-settings.test.ts 'rejects a step file with an unknown purpose'
- [x] `oxo init --map review=<skill>` is accepted, and `docs/domain-model.md` (ProjectContext) and `docs/components.md` describe `purpose` and the choice by kind
  - evidence: test/cli/skill-mappings.test.ts init --map review=code-review stored; docs/domain-model.md ProjectContext and docs/components.md step file describe purpose and the choice by kind
- [x] `oxo check` reports a mapped skill that an agent of a step starting that purpose cannot find as a warning naming purpose, skill and agent, as it does for a skill closed to model invocation; an agent whose steps never start the purpose is not checked
  - evidence: test/cli/check.test.ts 'checks a mapped skill only for the agents of the steps that start its purpose' (claude: no finding though codex build step lacks it; codex: run-skill-missing naming review, rev, codex)
- [x] The starter step `verify` and this repo's `.oxolotl/steps/review.md` name their purpose
  - evidence: src/logic/pipeline/starter.ts verify has purpose verify (test/cli/skill-mappings.test.ts checks the written file); .oxolotl/steps/review.md has purpose: review
- [x] `npm run verify` passes
  - evidence: npm run verify: 97 files, 1322 tests passed, lint and typecheck clean
