---
name: stage-stack
description: Interview the user and record technology choices for stage 5.
disable-model-invocation: true
---

# Technology stack

1. Work from the Git root. Read the existing architecture and stack decisions and inspect
   project manifests where present. Interview the user about the technology choices needed
   to support the architecture. Ask about existing commitments, team experience, deployment
   and maintenance constraints.
2. For each choice, lay out two or three viable options with their trade-offs and recommend one.
   Wait for the user's choice before drafting the decision. Settle at least one stack decision.
3. Show the proposed decisions, their paths and the `stack` entries pointing to them.
   Ask for explicit approval and wait. Revise with the user until they approve. Save the
   decisions as new numbered files under `docs/adr/NNNN-slug.md`, with `category: stack`.
   Reference replaced decisions with `supersedes`. Record the choices with their decision
   paths in `stack` in `.oxolotl/oxolotl.json`, preserving other choices and settings.
4. Report the saved decisions and close the stage with [the next step](../setup/next-step.md).
