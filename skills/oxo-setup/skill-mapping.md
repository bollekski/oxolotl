# Skill mapping

1. Read the current `skills` in `.oxolotl/oxolotl.json`. Build a proposal with one row for each
   daily-work purpose: `story`, `bug`, `fix`, `verify`, `review`, `coordinate` and `merge`.
   For each row, show the pipelines, steps or coordinator role, and agents that can start it.
   Mark the row **unused** when no pipeline starts it.
   - Follow each `.oxolotl/pipelines/*.json` entry in `steps` and `fix.step` to its
     `.oxolotl/steps/<step>.md`. A step starts its explicit `purpose`. Without one, a build
     starts `story` or `bug` according to item type, a verify starts `verify`, and a fix starts
     `fix`. An item's own skill takes precedence on build and fix steps.
   - Each coordinator starts `coordinate` with its brief. Show `merge` for an automatic merge
     after verification in a run with its own worktree. Use the agent of the step or
     coordinator, or the runner's default when omitted. On first setup, include the starter
     pipeline that init will install: build, verify and fix with a human merge, all using the
     runner's default agent.
2. Start with the existing mappings. For each used purpose, look for a skill available to
   every agent that starts it, in their skill lists, project and user folders, and enabled
   plugins. Include the bundled skills init installs. Read each candidate's `SKILL.md` to
   check that it fits and allows model invocation. Show the proposed invocation name
   (including any plugin namespace), changes to existing mappings and gaps.
3. Include stage or shaping choices only when the user asks for them. The bundled defaults
   are `oxo-stage <n>` for `stage-1` through `stage-6` and `oxo-shape` for `raw-epic` and
   `raw-feature`. For a pipeline step that names `cut`, propose a model-invocable shaping
   skill available to its agents.
4. Look in the same sources for a model-invocable skill available to the stage's agent for
   software design (modules, boundaries and dependency direction). When you find one, propose
   it as `software-design` on your own initiative, even when the user requested no stage
   mappings. Stage 4 applies it if approved, and works without it otherwise.
5. Ask the user to confirm or revise the proposal. Wait for explicit approval before passing
   one `--map <purpose>=<skill>` per approved change to init. A declined proposal keeps the
   current mapping.

## Run-end actions

When the user wants a session to act at the end of a run, propose an entry in
`hooks` with `on: "run.ended"`, `agent` and `prompt`. Include `model` and `effort` if
the user chooses them. Start the prompt with `/skill` when it calls one.
Set `wait: true` when the agent changes files. Ask the user to confirm the hook before
writing it into `.oxolotl/oxolotl.json`, then run `oxo check`.
