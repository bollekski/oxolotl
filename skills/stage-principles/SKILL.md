---
name: stage-principles
description: Interview the user and record project principles and verification gates for stage 6.
disable-model-invocation: true
---

# Principles and verification gates

1. Work from the Git root. Read the project settings, the rule packages listed in `rules`,
   other existing rules and the available build, lint and test commands. Interview the user
   about what every change must satisfy in this project. Translate automatable checks into named
   commands that run from the root and express the judgements that need review as principles.
   Leave out what an adopted rule package already says. Agree on at least one of each.
2. Show the resulting `principles` list and `verify` mapping from names to commands. Ask for
   explicit approval and wait. Revise with the user until they approve. Then write those
   fields in `.oxolotl/oxolotl.json`, preserving unrelated settings.
3. Report the saved principles and gates and close the stage with
   [the next step](../setup/next-step.md).
