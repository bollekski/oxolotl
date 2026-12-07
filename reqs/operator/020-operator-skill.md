---
type: story
blocked_by: [operator/010-stage-and-setup-skills]
review: required
built: e78c03d1e9beb78fa71cf4a037deceeaa97129ec
verified: 810cc1d17797158d0177501913fc9134b2d4cf69 review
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
  - evidence: skills/operator/SKILL.md frontmatter has no disable-model-invocation; description names flow questions, project state, direct change, new pipeline; test/skills/skill.test.ts
- [x] Asked about a flow (such as what happens after an unmet verdict), the operator answers from a bundled concept summary in `skills/operator/` that covers runs, steps, verdicts, fix rounds, merging, stages, debts and evolution, and changes nothing
  - evidence: skills/operator/concepts.md covers runs, steps, verdicts, fix rounds, merging, stages, debts, evolution (claims match src/logic pipeline/evolution contracts); SKILL.md keeps Flow read-only
- [x] Asked where the project stands, the operator reads it through `oxo` and the run reports and names the open decisions of the user, and changes nothing
  - evidence: skills/operator/SKILL.md 'Project state': oxo status/next/check, oxo messages, .oxolotl/runs/ end reports, lists open decisions; read-only
- [x] The procedures of `override` and `create-pipeline` are parts of `skills/operator/`, which the operator follows only on the user's request; for setup or a stage it points to `setup` or `stage`; `skills/override` and `skills/create-pipeline` are gone and `oxo init` removes their former copies
  - evidence: skills/operator/direct-change.md, new-pipeline.md (only on request); setup/stage branch; skills/override and skills/create-pipeline deleted; src/host/project-skills/retired.ts; test/cli/init.test.ts removes former copies
- [x] The plugin's actions for a direct change and a new pipeline start `operator` with a line that names the task; a new launch target starts `operator` without a task
  - evidence: src/host/plugin-worker/project-settings.ts skillCallOf; test/plugin-worker/operator.test.ts lines '/operator <task>' for direct-change/new-pipeline and '/operator' for target operator
- [x] Every page of the editor shows a button with the oxolotl logo in its head that starts the operator, labelled in English and German, with the launch feedback the settings page shows today
  - evidence: editor.ts passes operator.logoAction into createEditorHead shared by all pages, feedback below head; texts en/de shell.operator; test/plugin-ui/editor-head.test.ts logo button en/de
- [x] `docs/components.md` and `docs/domain-model.md` describe the operator; `docs/live-check/operator-020-operator-skill.md` lists the click steps
  - evidence: docs/components.md plugin-ui and bundled skills, docs/domain-model.md 'Operator', docs/live-check/operator-020-operator-skill.md with 6 click steps
- [x] `npm run verify` passes
  - evidence: npm run verify: 97 files, 1309 tests passed
