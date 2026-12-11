# Skill mapping

1. Read the current `skills` in `.oxolotl/oxolotl.json`. Build a proposal with one row for each
   daily-work purpose: `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and
   `merge`. For each row, show the pipelines, steps or coordinator role, and agents that can
   start it. Mark the row **unused** when no pipeline starts it.
   - Follow each `.oxolotl/pipelines/*.json` entry in `steps` and `fix.step` to its
     `.oxolotl/steps/<step>.md`. A step starts its explicit `purpose`. Without one, a build
     starts `story` or `bug` according to item type, a verify starts `verify`, and a fix starts
     `fix`. An item's own skill takes precedence on build and fix steps.
   - Each coordinator starts `coordinate` with its brief. For runs in their own worktree,
     show `deliver` for pipelines with a human merge and `merge` for an automatic merge
     after verification. Use the agent of the step or coordinator, or the runner's default
     when omitted. On first setup, include the starter pipeline that init will install:
     build, verify and fix with a human merge, all using the runner's default agent.
2. Start with the existing mappings. For each used purpose, look for a skill available to
   every agent that starts it, in their skill lists, project and user folders, and enabled
   plugins. Include the bundled skills init installs. Read each candidate's `SKILL.md` to
   check that it fits and allows model invocation. Show the proposed invocation name
   (including any plugin namespace), changes to existing mappings and gaps.
3. Include stage or shaping choices only when the user asks for them. The bundled defaults
   are `stage <n>` for `stage-1` through `stage-7` and `shape` for `raw-epic` and
   `raw-feature`. For a pipeline step that names `cut`, propose a model-invocable shaping
   skill available to its agents.
4. When you found a model-invocable skill for software design (modules, boundaries, the
   direction of dependencies; not the design of a user interface), propose it by yourself as
   `software-design`, which stage 4 applies. Without such a skill, leave the row out; the user
   can decline it, and stage 4 works without it.
5. Ask the user to confirm or revise the proposal. Wait for explicit approval before passing
   one `--map <purpose>=<skill>` per approved change to init. A declined proposal keeps the
   current mapping.
