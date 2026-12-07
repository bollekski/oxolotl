---
type: story
review: required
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
- [ ] `skills/stage/SKILL.md` holds the shared procedure once and one file per stage holds what differs (what to read, what to ask, what to write); `skills/stage-*` are gone
- [ ] Without a mapping, `oxo next --json` and `oxo status --json` give stage 3 the effective skill `stage` with source `bundled` and the stage number, and a project mapping `stage-3` still wins
- [ ] Starting an open stage without mapping from the plugin sends a line that starts with the invocation of `stage` and the stage number; a mapped stage skill starts as today
- [ ] `skills/setup/` holds the mapping procedure of `map-skills`, and `setup` says that a rerun revises only the mapping when the user asks only for that; `skills/map-skills` is gone
- [ ] On a project that holds copies of `stage-*` or `map-skills` from an earlier init, `oxo init` removes them from every pipeline agent's skill folder and lists the removals; a skill of the same name the user wrote (not a former bundled copy) stays
- [ ] `oxo init` drops a mapping `stage-<n>` that names the stage's former bundled skill, and keeps every other mapping
- [ ] `docs/components.md`, `docs/domain-model.md` and `docs/terminal.md` name the bundled skills as they are now
- [ ] `npm run verify` passes
