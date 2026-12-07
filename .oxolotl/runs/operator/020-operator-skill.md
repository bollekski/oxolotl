# Run report of operator/020-operator-skill

<!-- end-report:start -->
## End report

The operator answers questions and carries out direct changes

- Run: run_085172981942
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_ddb0a78011bf operator/020-operator-skill claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 76 tokens | Output: 30664 tokens | Cache: 3480705 tokens | Cost: 2.3126094 USD | Duration: 563635 ms | User messages: 0
- task_c1f9ec03a953 operator/020-operator-skill review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 24 tokens | Output: 4399 tokens | Cache: 710383 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 162671 ms | User messages: 0
<!-- end-report:end -->
