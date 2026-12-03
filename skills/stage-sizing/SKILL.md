---
name: stage-sizing
description: Interview the user and record project size and risk for stage 2.
disable-model-invocation: true
---

# Project sizing

1. Work from the Git root. Read the North Star when present and
   [the size and risk anchors](size-scale.md).
2. Interview the user about users and roles, platforms, deployables, integrations, and the
   expected epics and features. Compare these with the size anchors. Use the questions in
   the scale to decide between neighbouring sizes and state the assumptions behind the
   proposed size. Ask separately what a defect could cost, covering the risk factors in the
   scale. Choose the risk from those factors and cite the ones that determine it.
3. Show the proposed sizing record, path, and exact `size`, `risk` and `sizing` values. Ask
   for explicit approval and wait. Revise with the user until they approve. Then save the
   Markdown with `kind: sizing` under `docs/` (usually `docs/sizing.md`), preserving earlier
   assessments when superseding them. Set `size`, `risk` and `sizing` (the repository-relative
   record path) in `.oxolotl/oxolotl.json`. Preserve the other settings.
4. Recommend the further stages: `proposedStages` from `oxo status --json`, which size and
   risk decide, with the reason from the saved size, risk and record. Ask the user to
   confirm or revise them and wait. Then run `oxo init --stages <list>` from the Git root with
   1, 2 and every confirmed stage; it replaces the stage list and keeps every other setting.
5. Report the saved path and settings and close the stage with
   [the next step](../setup/next-step.md).
