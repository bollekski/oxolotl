# Run report of operator/010-stage-and-setup-skills

<!-- end-report:start -->
## End report

One bundled stage skill, the skill mapping inside setup

- Run: run_085172981942
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `skills/stage/SKILL.md` holds the shared procedure once and one file per stage holds what differs (what to read, what to ask, what to write); `skills/stage-*` are gone
  - evidence: skills/stage/SKILL.md holds the shared procedure, now also pointing to each stage file's Then step (28ce125); skills/stage/1-north-star.md to 7-rules.md hold read/ask/write; no skills/stage-* left
- [x] Without a mapping, `oxo next --json` and `oxo status --json` give stage 3 the effective skill `stage` with source `bundled` and the stage number, and a project mapping `stage-3` still wins
  - evidence: test/cli/stages.test.ts "runs the bundled stage skill with the stage number and a mapped skill instead": stage 3 gives {name: stage, source: bundled, stage: 3}; mapping stage-3 wins; src/logic/stages/index.ts skillOf
- [x] Starting an open stage without mapping from the plugin sends a line that starts with the invocation of `stage` and the stage number; a mapped stage skill starts as today
  - evidence: test/plugin-worker/operator.test.ts operator.launch: unmapped target 3 sends `/stage 3 When the skill calls oxo, …`, mapped target 2 sends `/personal-sizing …`; src/host/plugin-worker/project-settings.ts stageSkillCall
- [x] `skills/setup/` holds the mapping procedure of `map-skills`, and `setup` says that a rerun revises only the mapping when the user asks only for that; `skills/map-skills` is gone
  - evidence: skills/setup/skill-mapping.md holds the map-skills procedure, step 4 of skills/setup/SKILL.md uses it, the intro says a rerun revises only the mapping when the user asks only for that; skills/map-skills gone
- [x] On a project that holds copies of `stage-*` or `map-skills` from an earlier init, `oxo init` removes them from every pipeline agent's skill folder and lists the removals; a skill of the same name the user wrote (not a former bundled copy) stays
  - evidence: test/cli/init.test.ts "removes former bundled skills and their stage mappings and keeps the user's own"; src/host/project-skills/retired.ts hashes match every SKILL.md version in git history of the eight retired skills
- [x] `oxo init` drops a mapping `stage-<n>` that names the stage's former bundled skill, and keeps every other mapping
  - evidence: test/cli/init.test.ts same test: stage-2=stage-sizing dropped, stage-3=stage-sizing and stage-7=my-rules kept; src/data/project-settings.json/initialize.ts withoutFormerStageSkills
- [x] `docs/components.md`, `docs/domain-model.md` and `docs/terminal.md` name the bundled skills as they are now
  - evidence: docs/components.md, docs/domain-model.md, docs/terminal.md name stage (as /stage <n>), setup with the skill mapping and the other bundled skills; no reference to stage-* or map-skills outside the retirement notes
- [x] `npm run verify` passes
  - evidence: npm run verify on 28ce125: 97 test files, 1304 tests passed; typecheck and lint clean

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_0af8d867de13 operator/010-stage-and-setup-skills claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 68 tokens | Output: 33166 tokens | Cache: 3147614 tokens | Cost: 2.2815957 USD | Duration: 423874 ms | User messages: 0
- task_1769b9f59242 operator/010-stage-and-setup-skills review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 20 tokens | Output: 6376 tokens | Cache: 456053 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 251708 ms | User messages: 0
<!-- end-report:end -->
