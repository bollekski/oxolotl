# Stage 2: Sizing

- **Read:** the North Star when present and [the size and risk anchors](size-scale.md).
- **Ask:** users and roles, platforms, deployables, integrations, and the expected epics and
  features. Compare them with the size anchors, use the questions of the scale to decide between
  neighbouring sizes and state the assumptions behind the proposed size. Ask separately what a
  defect could cost, covering the risk factors of the scale; choose the risk from them and cite
  the ones that decide it.
- **Write:** the sizing record with `kind: sizing` under the configured documentation folder (usually `<docs>/sizing.md`),
  keeping earlier assessments when superseding them, and `size`, `risk` and `sizing` (the
  record's repository-relative path) in `.oxolotl/oxolotl.json`.
- **Then:** recommend the further stages using `proposedStages` from `oxo status --json`, with the
  reason from the saved size, risk and record. In an [adopted project](project-records.md#adopted-project), account for decisions
  already recorded and recommend stage 6 when runs need gates. Ask the user to confirm or
  revise the selection and wait.
  Run `oxo init --stages <list>` with 1, 2 and every confirmed stage; it replaces the stage list
  and keeps every other setting.
