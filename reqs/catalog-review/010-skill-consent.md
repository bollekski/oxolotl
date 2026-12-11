---
type: story
review: required
built: 54b4be1f309bfcb4ed521b73c856874241137bfd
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
- [x] Starting a session with a bundled skill, or a run whose agents lack bundled skills, writes nothing until the user confirms a dialog that lists every target path; cancelling leaves the project unchanged and starts nothing
  - evidence: test/cli/ui.test.ts prüft Run-Vorschau ohne Dateien oder Lauf. test/project-skills/consent.test.ts prüft Session-Pfade. Die Startdialoge senden bei Abbruch keine Freigabe.
- [x] When the bundled skills differ from the installed ones, starting a session or run first shows a dialog that lists every path oxolotl would change, add or delete; nothing is written before the user confirms
  - evidence: src/host/project-skills/consent.ts plant neue, geänderte und gelöschte Dateien vor dem Start. test/project-skills/consent.test.ts prüft die erneute Vorschau nach einer Dateiänderung.
- [x] A file oxolotl installed and the user changed since is marked in that dialog and stays as it is unless the user chooses to overwrite it
  - evidence: test/project-skills/consent.test.ts prüft Markierung, Erhalt ohne Auswahl und Überschreiben des ausgewählten Pfads.
- [x] Neither the dialog's install nor `oxo init` overwrites or deletes a file oxolotl did not install; a conflict stops the install with a message that names the file and the next step
  - evidence: test/cli/init.test.ts und test/project-skills/consent.test.ts prüfen den Konflikt vor Skill-Schreibzugriffen, mit Pfad und Hinweis zum Umbenennen oder Verschieben.
- [x] Every bundled skill folder except `oxolotl` carries the prefix `oxo-`, and every reference to a bundled skill uses the new name
  - evidence: skills/ und .oxolotl/oxolotl.json führen die Präfixnamen. test/project-skills/has-bundled-skill.test.ts und test/skills/skill.test.ts prüfen neue Namen und installierte Frontmatter.
- [x] A removal action in the views and in the CLI deletes exactly the files oxolotl installed and leaves every other file in the skill folders
  - evidence: test/cli/init.test.ts und test/project-skills/consent.test.ts prüfen selektive Entfernung. Die Skills-Abschnitte in Orca und herdr verwenden dieselbe Dateiliste.
- [x] `oxo init` lists every path it wrote
  - evidence: oxo init zeigt Wrote/Installed und liefert written im JSON. test/cli/init.test.ts prüft Skill, Besitzliste, Marker und Anweisungsdatei.
- [x] The README names the install step, the confirmation and the removal action
  - evidence: README.md, First run, nennt Install and start, oxo init, Settings → Skills → Remove skills und oxo skills remove.
