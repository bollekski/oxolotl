---
name: setup
description: Set up the project tracker and map available skills with the operator.
disable-model-invocation: true
---

# Set up the project

Work from the Git root. A rerun changes only what the user changes: `oxo init` keeps every
setting and mapping it is not told to change, and refreshes oxolotl's bundled skills.

1. Read `.oxolotl/oxolotl.json` if present. Recommend the existing tracker, local files for work
   kept in Git, or GitHub if the project already uses GitHub Issues. Explain the recommendation
   and wait for the user's choice. Pass `--tracker` for a new project or a change.
2. Keep the existing stage selection on a rerun. For a new project, select the North Star and
   sizing with `--stages 1,2`. Use `--stages none` if the user asks to skip both. A stage runs
   its bundled skill until a mapping replaces it.
3. Check each pipeline agent's CLI with its version command. Read the agents of the step files
   `.oxolotl/steps/*.md` and of the coordinators in `.oxolotl/pipelines/*.json`; one without an
   explicit agent and the built-in steps use the runner's default agent, the agent running this
   setup if you cannot tell. If a CLI is missing, name the installation step and wait.
4. Use [map-skills](../map-skills/SKILL.md) to discover skills and agree on the mapping with the
   user, and have it return the confirmed `--map` arguments without writing. A declined
   proposal leaves the mapping as it is.
5. Run `oxo init --json` once with the tracker and stage flags that apply and one `--map` per
   approved change. If the GitHub remote or login check fails, relay the diagnostic and rerun
   after the user resolves it. Then run `oxo check` and resolve each `run-skill-missing`
   warning with the user.
6. Report the saved tracker and stages, any diagnostic, the skill files and the `AGENTS.md`
   block that init reports, and the mapping from purpose to skill as `skills` in
   `.oxolotl/oxolotl.json` holds it, one line per purpose. Then continue with
   [the next step](next-step.md).
