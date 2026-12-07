---
type: story
blocked_by: [operator/010-stage-and-setup-skills]
review: required
built: e78c03d1e9beb78fa71cf4a037deceeaa97129ec
---
# The operator answers questions and carries out direct changes

## Goal
The user asks the operator, in any agent session or through a button in the plugin, how a flow works or where the project stands, and gets an answer from the project's actual state. The same skill carries out a direct change or creates a pipeline when the user asks, so `override` and `create-pipeline` stop being skills of their own.

## Context
- `skills/override/SKILL.md` and `skills/create-pipeline/SKILL.md` carry `disable-model-invocation: true`; the plugin starts them through the targets `override` and `create-pipeline` of `OperatorTarget` (`src/host/plugin-worker.contract/project-settings.ts`), from the Pipelines page (`src/host/plugin-ui/pipelines/page.ts`) and the start dialog (`src/host/plugin-ui/start/dialog.ts`). `test/plugin-worker/operator.test.ts` covers the launch.
- The state comes from `oxo status`, `oxo next`, `oxo show`, `oxo check`, `oxo messages` and the end reports in `.oxolotl/runs/`. oxolotl's `docs/` do not reach the user's project, so the skill bundles its own concept summary.
- The editor head is `src/host/plugin-ui/editor-head.ts`.

Design: deliberately without design. The user decided on 2026-12-07 that a button with the oxolotl logo in the editor head is enough; the UI is reworked later.

Feature: `operator`. Blocked by `operator/010-stage-and-setup-skills`, whose init cleanup this story extends. Fits one session: one skill with three parts, one launch target, one button and their tests.

## Acceptance criteria
- [x] `skills/operator/SKILL.md` may be invoked by the model; its description names questions about oxolotl's flows and the project's state, direct changes and new pipelines
  - evidence: skills/operator/SKILL.md has no disable-model-invocation; its description names flow questions, project state, direct change and new pipeline; test/skills/skill.test.ts installs it
- [x] Asked about a flow (such as what happens after an unmet verdict), the operator answers from a bundled concept summary in `skills/operator/` that covers runs, steps, verdicts, fix rounds, merging, stages, debts and evolution, and changes nothing
  - evidence: skills/operator/concepts.md covers runs, steps, verdicts, fix rounds, merging, stages, debts and evolution; skills/operator/SKILL.md branch Flow answers from it and keeps Flow read-only
- [x] Asked where the project stands, the operator reads it through `oxo` and the run reports and names the open decisions of the user, and changes nothing
  - evidence: skills/operator/SKILL.md section Project state: oxo status/next/check, oxo messages, end reports in .oxolotl/runs/, lists the user's open decisions; read-only
- [x] The procedures of `override` and `create-pipeline` are parts of `skills/operator/`, which the operator follows only on the user's request; for setup or a stage it points to `setup` or `stage`; `skills/override` and `skills/create-pipeline` are gone and `oxo init` removes their former copies
  - evidence: skills/operator/direct-change.md and new-pipeline.md, followed only on request; Setup-or-stage branch points to setup/stage; skills/override and skills/create-pipeline deleted; src/host/project-skills/retired.ts; test/cli/init.test.ts removes their former copies
- [x] The plugin's actions for a direct change and a new pipeline start `operator` with a line that names the task; a new launch target starts `operator` without a task
  - evidence: src/host/plugin-worker/project-settings.ts skillCallOf; targets direct-change, new-pipeline, operator; test/plugin-worker/operator.test.ts lines /operator <task> and /operator
- [x] Every page of the editor shows a button with the oxolotl logo in its head that starts the operator, labelled in English and German, with the launch feedback the settings page shows today
  - evidence: src/host/plugin-ui/editor-head.ts + settings/operator.ts logoAction, wired in editor.ts with operator.feedback below the head; test/plugin-ui/editor-head.test.ts 'starts the operator without a task from the logo button' en/de
- [x] `docs/components.md` and `docs/domain-model.md` describe the operator; `docs/live-check/operator-020-operator-skill.md` lists the click steps
  - evidence: docs/components.md (bundled skills, plugin-ui), docs/domain-model.md section Operator, docs/live-check/operator-020-operator-skill.md (local, docs/live-check is gitignored)
- [x] `npm run verify` passes
  - evidence: npm run verify: 97 files, 1309 tests passed
