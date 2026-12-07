---
name: map-skills
description: Discover installed skills and agree on project mappings during setup or when asked to revise mappings.
---

# Map skills

1. Work from the Git root. Read the current `skills` in `.oxolotl/oxolotl.json` when present. Find the agents that use the skills from the step files
   in `.oxolotl/steps/` and coordinator settings in `.oxolotl/pipelines/`. A missing agent uses
   the runner's default. The operator uses the stage skills.
2. Discover skills from the relevant agents' available skill lists, project and user skill folders,
   and enabled plugins. Include the skills shipped alongside this skill when setting up a new
   project. Init installs them for the pipeline agents. Read the candidates' `SKILL.md` files
   to check their purpose and invocation rules. Verify each candidate is available to the agents
   that will use it, and use the exact invocation name, including a namespace where needed.
3. Propose one skill per purpose, starting with the existing mappings. Show which entries would
   change and which purposes lack a suitable skill. The purposes are `raw-epic`, `raw-feature`,
   `cut`, `story`, `bug`, `verify`, `fix`, and `stage-1` through `stage-7` for the North Star,
   sizing, factory, architecture, stack, principles and gates, and rule packages. For `cut`,
   `story`, `bug`, `verify`, and `fix`, choose skills the model can invoke. A skill with
   `disable-model-invocation: true` is suitable only for a user-started purpose. Without a
   mapping, the stage purposes and `raw-epic` and `raw-feature` run the bundled skills (`stage-*`,
   `shape`); propose another one only where an installed skill fits better.
4. Ask the user to confirm or revise the proposal. Wait for explicit approval. On cancellation,
   return without writing. For each approved change, make one `--map <purpose>=<skill>` argument.
   When called by another skill, return the arguments for its init call. When called directly,
   run `oxo init` only if there are approved changes, then report the saved changes.
