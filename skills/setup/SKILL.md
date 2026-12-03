---
name: setup
description: Guide project setup through the skillset and tracker, then hand over to the North Star.
disable-model-invocation: true
---

# Set up the project

Work from the Git root. Read its `.oxolotl/oxolotl.json` if present and run `oxo init --help` for
the flags and the skillset adapters. Ask the following questions in order, one at a time.
Give a recommendation with its reason and wait for each answer. Use an existing choice as the
starting point: a rerun of setup changes only what the user changes, because `oxo init` keeps
the settings and skill mappings it is not told to change. It refreshes oxolotl's bundled skills
to the installed release and leaves every other skill alone.

1. **Own skillset.** Ask "Do you want to set up a skillset?", yes or no. It comes first because
   the stages and every work item run with the skills mapped here. On yes, recommend the
   skillset the user already works with and offer the adapters `oxo init --help` lists for
   `--skillset`; for another installed skillset, use `oxolotl` as the adapter and pass the
   actual skillset to the mapping step. On no, use the bundled `oxolotl` skillset, which needs
   no separate installation.
2. **Tracker.** Recommend local files for work kept in Git, or the GitHub tracker if this
   project already manages its work in GitHub Issues.

Setup asks no stages question. It selects the North Star (1) and the sizing (2) with
`--stages 1,2`; the sizing recommends the further stages from the project's size. Pass
`--stages none` only when the user says they want neither. On a rerun whose
`.oxolotl/oxolotl.json` already lists stages, leave `--stages` out: it replaces the list.

Check each pipeline agent's CLI with its version command. Read the agents of the step files
`.oxolotl/steps/*.md` and of the coordinators in `.oxolotl/pipelines/*.json`; one without an
explicit agent and the built-in steps use the runner's default agent, the agent running this
setup if you cannot tell. If a CLI is missing, name the installation step and wait.

Run `oxo init --tracker <tracker> --skillset <adapter> --stages 1,2` with the confirmed
answers. For the GitHub tracker it checks `origin` and the GitHub login, and on
failure it writes nothing and names the missing step: relay that step, wait, and rerun.
On success, each diagnostic names a command that installs the skillset for a pipeline agent
that lacks it. Show those commands and ask permission before running any of them; run them
from the Git root and check their result. If the user declines installation, ask which
available skillset to use instead or end setup.

On yes to the first question, invoke [map-skills](../map-skills/SKILL.md) with the selected
skillset and the confirmed tracker, skillset adapter and stage flags. Have it write the settings
with a single `oxo init --tracker <tracker> --skillset <adapter> --stages 1,2` call that includes
one `--map` for each confirmed mapping. Its init call is a midpoint: setup continues here.

On both answers, setup is done only after this close. Report the resulting settings, any
installation diagnostic, the skill files and the `AGENTS.md` block that init reports, and the
mapping from purpose to skill as `skills` in `.oxolotl/oxolotl.json` holds it, one line per
purpose. Then close setup
with [the next step](next-step.md), which hands over to stage 1.
