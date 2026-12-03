---
name: stage-north-star
description: Interview the user and record the project's North Star for stage 1.
disable-model-invocation: true
---

# North Star

1. Work from the Git root. Read the supplied material, an existing `north-star.md`, the README,
   `docs/` and the decisions under `docs/adr/`. When they already state the problem and goals,
   propose to adopt that content and ask only about gaps and conflicts. Otherwise interview the
   user about the problem, who has it, their current workflow, the desired outcome, and the
   scope and constraints. Ask how they would recognize success.
2. Show the proposed North Star. It opens with `kind: north-star` in its frontmatter and quotes
   the user's original request verbatim under `## Original request`; a revision keeps that
   section as written. Ask for explicit approval and wait. Revise the proposal with the user
   until they approve it. After approval, save it as `north-star.md` in the Git root. Name the
   source document IDs in `sources` when you drew from recorded material.
3. Report the saved path and close the stage with [the next step](../setup/next-step.md).
