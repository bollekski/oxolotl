---
name: stage-factory
description: Interview the user and record whether to use the factory for stage 3.
disable-model-invocation: true
---

# Factory decision

1. Work from the Git root. Read the North Star, sizing and existing factory decisions when
   present. Ask how the user wants to build and review work, and what repeatable work
   would justify factory overhead. Use the `factory` recommendation from `oxo status --json`
   when sizing supplies one.
2. Lay out two or three options, such as the full factory, the factory for part of the work, or
   building by hand, each with its trade-offs and consequences, and recommend one. Wait for the
   user's choice before drafting the decision.
3. Show the decision, the options it rejects, its consequences and the proposed path. Ask for
   explicit approval and wait. Revise with the user until they approve. Record either outcome
   as a decision with `category: factory` in a new `docs/adr/NNNN-slug.md`, using the next
   available decision number. If it replaces an earlier decision, reference it with
   `supersedes`.
4. Report the saved decision and close the stage with [the next step](../setup/next-step.md).
