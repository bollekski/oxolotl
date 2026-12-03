---
name: stage-architecture
description: Interview the user and record architecture decisions for stage 4.
disable-model-invocation: true
---

# Architecture decisions

1. Work from the Git root. Read the North Star, sizing, the README, `docs/` and the existing
   decisions. When they already document the architecture, propose to adopt it as decisions and
   ask only about gaps and conflicts. Otherwise interview the user about the boundaries and
   constraints the project needs to settle, such as deployables, responsibilities, data
   ownership and external interfaces.
2. For each open question, lay out two or three viable options with their trade-offs and
   recommend one. Wait for the user's choice before drafting the decision. Settle at least one
   architecture decision.
3. Show each proposed decision, its reason, consequences and path. Ask for explicit approval and
   wait. Revise with the user until they approve. Write one Markdown file per decision under
   `docs/adr/NNNN-slug.md`, with `category: architecture` and a new decision number. Reference
   replaced decisions with `supersedes`.
4. Report the saved decisions and close the stage with [the next step](../setup/next-step.md).
