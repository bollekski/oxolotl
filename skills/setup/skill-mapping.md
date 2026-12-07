# Skill mapping

1. Read the current `skills` in `.oxolotl/oxolotl.json` when present. Find the agents that use
   the skills from the step files in `.oxolotl/steps/` and the coordinator settings in
   `.oxolotl/pipelines/`. A missing agent uses the runner's default. The operator uses the skills
   of the stage purposes.
2. Discover skills from the relevant agents' available skill lists, project and user skill
   folders, and enabled plugins. Include the skills shipped alongside this one when setting up a
   new project; init installs them for the pipeline agents. Read the candidates' `SKILL.md` files
   to check their purpose and invocation rules. Verify each candidate is available to the agents
   that will use it, and use the exact invocation name, including a namespace where needed.
3. Propose one skill per purpose, starting with the existing mappings. Show which entries would
   change and which purposes lack a suitable skill. The purposes are `raw-epic`, `raw-feature`,
   `cut`, `story`, `bug`, `verify`, `review`, `fix`, `coordinate`, `deliver`, `merge`, and `stage-1`
   through `stage-7` for the North Star,
   sizing, factory, architecture, stack, principles and gates, and rule packages. A run's
   coordinator starts `coordinate` with its brief, `deliver` after the last item of a run in its
   own worktree under `merge: human` (such as opening a pull request), and `merge` in place of the
   automatic merge under `merge: auto`. For `cut`, `story`, `bug`, `verify`, `review`, `fix`,
   `coordinate`, `deliver` and `merge`, choose skills the model can invoke. A skill with
   `disable-model-invocation: true` is suitable only for a user-started purpose. Without a
   mapping, the stage purposes run the bundled `stage` with their number, and `raw-epic` and
   `raw-feature` the bundled `shape`; propose another one only where an installed skill fits
   better.
4. Ask the user to confirm or revise the proposal and wait for explicit approval. A declined
   proposal leaves the mapping as it is. Each approved change becomes one
   `--map <purpose>=<skill>` argument for init.
