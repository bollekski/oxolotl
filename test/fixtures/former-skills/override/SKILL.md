---
name: override
description: Carry out a direct request, run project verification gates and commit.
disable-model-invocation: true
---

# Override

1. Carry out the user's request in this session. Follow the repository's rules for the
   change. Bypass work items, runs and stage checks.
2. Read `verify` in the Git root's `.oxolotl/oxolotl.json`. Run every labelled command from that
   root, along with any pre-commit gates the repository requires. Report when no project
   verification commands are configured. If a gate fails, fix failures within the request
   and rerun the gates. Stop before committing if a gate still fails and report it.
3. Stage the changes made for this request and commit them with a subject starting
   `override:`. Report the commit and the gate results.
