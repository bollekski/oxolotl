---
name: map-skills
description: Map an installed skillset to project purposes during setup or on request.
---

# Map skills

1. Identify the selected skillset from the request or the project's `.oxolotl/oxolotl.json`. If
   the choice is unclear, ask the user which installed skillset to use. Read its
   `SKILL.md` files in the pipeline agents' project skills, user skills, and installed
   plugins, as applicable. Use the names by which the agents invoke the skills, including
   a namespace when required. For the bundled skillset during first setup, read its skills
   from the same bundle as this skill. A skillset needs no adapter to be mapped.
2. Propose one installed skill for each purpose it covers. Base the proposal on what the
   skill does, using the existing mapping as context. Show every purpose, including any
   with no suitable skill, and identify any existing entries or adapter defaults that would
   still apply. An adapter default names a skill without namespace; where the agents invoke
   that skill only under a namespace, propose the namespaced name for its purpose. The
   purposes are `raw-epic`, `raw-feature`, `cut`, `story`, `bug`, `verify`, `review`, `fix`, and `stage-1` through `stage-7` for the North Star, sizing,
   factory decision, architecture, stack, principles and gates, and rule packages.
   Read the frontmatter of every proposed skill and name each one with
   `disable-model-invocation: true`. A run's agent starts the skills of `story`, `bug`,
   `fix`, `verify` and `cut` without a user and so cannot start such a skill: for each of
   these purposes with a locked skill, propose an installed skill without that line, or say
   that none fits.
3. Ask the user to confirm or revise the proposal. Once confirmed, run
   `oxo init --map <purpose>=<skill>` with one `--map` for each accepted entry.
   During setup include the confirmed tracker, skillset adapter and stage flags in that same
   call. If no entries were accepted, run init with the setup flags only during setup.
   If the user cancels or withholds confirmation, stop before invoking init.
4. During setup, return to setup's closing report and next step once init has run.
