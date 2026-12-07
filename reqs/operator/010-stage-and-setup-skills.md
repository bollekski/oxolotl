---
type: story
review: required
built: f306d07b1649f9517eca376ac258a658ad8f463b
verified: 26e3188977ed5e3214511bbb504743119c32daca review
---
# One bundled stage skill, the skill mapping inside setup

## Goal
The seven stages run one bundled skill `stage`, which holds their shared procedure once, and setup agrees on the skill mapping without a skill of its own. The user sees fewer skills and the stages read alike.

## Context
- `src/cross-cutting/stage.model/index.ts` (`stageSkills`) names one bundled skill per stage; `src/logic/stages/index.ts` (`skillOf`) returns it as `effectiveSkill` with `source: "bundled"`. The plugin starts a stage through `openStageSkill` in `src/host/plugin-worker/project-settings.ts`, with the line `/<skill> When the skill calls oxo, use <bundled CLI> …` (`docs/live-check/main-operator-line.md`).
- The seven `skills/stage-*/SKILL.md` share their steps: read the records, interview, lay out options and recommend one, show the proposal and wait for approval, write, close with `skills/setup/next-step.md`. `stage-sizing` and `stage-rules` carry extra files (`size-scale.md`, `packages/`).
- `skills/map-skills/SKILL.md` is called by `setup` step 4 and directly to revise mappings.
- `oxo init` copies `skills/` into each pipeline agent's skill folder; `test/cli/init.test.ts`, `test/cli/stages.test.ts`, `test/skills/skill.test.ts` and `test/project-skills/has-bundled-skill.test.ts` name the current skills. This repo's `.oxolotl/oxolotl.json` maps `stage-1` to `stage-7` to the current bundled names.

Feature: `operator`. Fits one session: skill files move and shrink, one model constant, one launch line, the init cleanup and their tests.

## Acceptance criteria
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
