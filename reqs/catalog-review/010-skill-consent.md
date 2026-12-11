---
type: story
review: required
---
# Skills install only after confirmation, in folders of their own, and can be removed

## Goal
A user sees which paths oxolotl will write before it writes a skill into a project, keeps every
skill file of their own, and removes oxolotl's skills again with one action.

## Context
- Today launching a bundled operator skill installs every bundled skill as a side effect:
  `prepareOperatorSkill` in `src/host/ui-composition/ui-services.ts` calls
  `installProjectSkills` in `src/host/project-skills/index.ts`, which copies with
  `cp(..., { recursive: true, force: true })` and so overwrites files of the user.
- `oxo init` installs the skills as well (`src/host/cli/main.ts`); running it is the user's
  explicit step, so it needs no dialog, but it lists the paths it wrote and keeps foreign files too.
- Bundled skill folders get the prefix `oxo-`; `oxolotl` keeps its name, which is oxolotl's own, so a skill of the user rarely shares a name with
  one of oxolotl's. Every reference to a renamed skill follows (pipelines, steps, agent
  instructions, `skill:` facts); `removeRetiredSkills` removes the folders under their old names
  only where oxolotl installed them.
- oxolotl records the files it installed per project with their content, so removal and the
  overwrite check know what is its own and whether the user changed it since.
- Decision (user, 2026-12-08): oxolotl asks before every write into a skill folder, updates of its
  own skills and the removal of retired ones included, because the user may have changed a skill.
  A file the user changed counts as theirs until they choose to overwrite it.
- Design: `docs/designs/app-shell/050-settings-accordion/` with `settings.html` and
  `board.html`: the query `skills=installed|missing` shows the Skills section either way,
  `dialog=install|update|conflict|remove` opens the install confirmation, the update
  confirmation, the conflict message or the removal confirmation. The confirmation appears wherever the views start the operator or a run (the run's start dialog).

## Acceptance criteria
- [ ] Starting a session with a bundled skill, or a run whose agents lack bundled skills, writes nothing until the user confirms a dialog that lists every target path; cancelling leaves the project unchanged and starts nothing
- [ ] When the bundled skills differ from the installed ones, starting a session or run first shows a dialog that lists every path oxolotl would change, add or delete; nothing is written before the user confirms
- [ ] A file oxolotl installed and the user changed since is marked in that dialog and stays as it is unless the user chooses to overwrite it
- [ ] Neither the dialog's install nor `oxo init` overwrites or deletes a file oxolotl did not install; a conflict stops the install with a message that names the file and the next step
- [ ] Every bundled skill folder except `oxolotl` carries the prefix `oxo-`, and every reference to a bundled skill uses the new name
- [ ] A removal action in the views and in the CLI deletes exactly the files oxolotl installed and leaves every other file in the skill folders
- [ ] `oxo init` lists every path it wrote
- [ ] The README names the install step, the confirmation and the removal action
