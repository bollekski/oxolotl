---
type: story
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
- Bundled skill folders get the prefix `oxo-`, so a skill of the user rarely shares a name with
  one of oxolotl's. Every reference to a renamed skill follows (pipelines, steps, agent
  instructions, `skill:` facts); `removeRetiredSkills` removes the folders under their old names
  only where oxolotl installed them.
- oxolotl records the files it installed per project, so removal and the overwrite check know
  what is its own.
- Design: `docs/designs/catalog-review/010-skill-consent/` with `confirm-install.html` (the
  confirmation listing the target paths) and `remove-skills.html` (the removal action). The
  user provides the drafts; until they lie there, stop and name them.

## Acceptance criteria
- [ ] Starting a session with a bundled skill that is not installed writes nothing until the user confirms a dialog that lists every target path; cancelling leaves the project unchanged
- [ ] Neither the dialog's install nor `oxo init` overwrites or deletes a file oxolotl did not install; a conflict stops the install with a message that names the file and the next step
- [ ] Every bundled skill folder carries the prefix `oxo-`, and every reference to a bundled skill uses the new name
- [ ] A removal action in the views and in the CLI deletes exactly the files oxolotl installed and leaves every other file in the skill folders
- [ ] `oxo init` lists every path it wrote
- [ ] The README names the install step, the confirmation and the removal action
