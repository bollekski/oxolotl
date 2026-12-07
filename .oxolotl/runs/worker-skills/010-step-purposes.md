# Run report of worker-skills/010-step-purposes

<!-- end-report:start -->
## End report

A step starts the skill of the purpose it names

- Run: run_085172981942
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] A step file with `purpose: review` whose project maps `review` gets a brief that starts with the invocation of that skill in the step agent's syntax
  - evidence: test/logic/run-start.test.ts 'starts the brief of a verify with purpose review with /code-review'; .oxolotl/steps/review.md and fixture review.md read purpose review
- [x] A step file without `purpose` keeps today's choice by kind, except a fix step: its brief starts with the item's own `skill` when the item has one, else with `skills.fix`, else with no skill
  - evidence: test/logic/run-start.test.ts rows 'build/verify/fix without purpose' and 'starts the brief of a fix step without purpose with no skill'; skillOf in src/logic/pipeline/brief.ts
- [x] A build or fix step with `purpose` set to another purpose still starts the item's own `skill` when the item has one
  - evidence: test/logic/run-start.test.ts rows 'build with purpose review' and 'fix with purpose review' start the item skill /tdd
- [x] A step file with an unknown `purpose` fails `oxo check` with the file, the value and the known purposes
  - evidence: test/cli/check.test.ts 'fails on a step file with an unknown purpose' (exit 1, file, value, purposes cut..fix); test/data/project-settings.test.ts rejects audit and stage-1
- [x] `oxo init --map review=<skill>` is accepted, and `docs/domain-model.md` (ProjectContext) and `docs/components.md` describe `purpose` and the choice by kind
  - evidence: test/cli/skill-mappings.test.ts stores init --map review=code-review; docs/domain-model.md ProjectContext and docs/components.md step file describe purpose and the choice by kind
- [x] `oxo check` reports a mapped skill that an agent of a step starting that purpose cannot find as a warning naming purpose, skill and agent, as it does for a skill closed to model invocation; an agent whose steps never start the purpose is not checked
  - evidence: test/cli/check.test.ts 'checks a mapped skill only for the agents of the steps that start its purpose' (run-skill-missing names review, rev, codex; claude unchecked)
- [x] The starter step `verify` and this repo's `.oxolotl/steps/review.md` name their purpose
  - evidence: src/logic/pipeline/starter.ts verify has purpose verify, checked in test/cli/skill-mappings.test.ts; .oxolotl/steps/review.md has purpose: review
- [x] `npm run verify` passes
  - evidence: npm run verify: 97 files, 1323 tests passed, typecheck and lint clean

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_a655ab1e86d0 worker-skills/010-step-purposes claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 80 tokens | Output: 28523 tokens | Cache: 3697736 tokens | Cost: 2.2893528 USD | Duration: 582639 ms | User messages: 0
- task_d9e1a82d6051 worker-skills/010-step-purposes review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 8719 tokens | Cache: 719507 tokens | Cost: 0.770834 USD | Duration: 301253 ms | User messages: 0
<!-- end-report:end -->
