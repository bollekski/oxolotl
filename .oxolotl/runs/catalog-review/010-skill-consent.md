# Run report of catalog-review/010-skill-consent

<!-- end-report:start -->
## End report

Skills install only after confirmation, in folders of their own, and can be removed

- Run: run_af57ad523a93
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Starting a session with a bundled skill, or a run whose agents lack bundled skills, writes nothing until the user confirms a dialog that lists every target path; cancelling leaves the project unchanged and starts nothing
  - evidence: test/cli/ui.test.ts prüft die Run-Vorschau ohne Dateien und ohne Lauf; test/project-skills/consent.test.ts prüft die Session-Pfade; withSkillConsent in src/host/plugin-ui/settings/skill-consent.ts liefert bei Abbruch cancelled, ohne Freigabe zu senden. npm run verify grün.
- [x] When the bundled skills differ from the installed ones, starting a session or run first shows a dialog that lists every path oxolotl would change, add or delete; nothing is written before the user confirms
  - evidence: src/host/project-skills/consent.ts plant added/changed/deleted vor dem Start, Hash-geprüfte Plan-ID; test/project-skills/consent.test.ts prüft die neue Vorschau nach einer Dateiänderung.
- [x] A file oxolotl installed and the user changed since is marked in that dialog and stays as it is unless the user chooses to overwrite it
  - evidence: planProjectSkills markiert edited gegen den Hash in .oxolotl/installed-skills.json; applyProjectSkills überschreibt nur Pfade aus overwrite; test/project-skills/consent.test.ts prüft Markierung, Erhalt und Überschreiben.
- [x] Neither the dialog's install nor `oxo init` overwrites or deletes a file oxolotl did not install; a conflict stops the install with a message that names the file and the next step
  - evidence: planProjectSkills wirft SkillConflict für fremde Dateien vor jedem Skill-Schreibzugriff, Meldung mit Pfad und 'Move or rename'; test/cli/init.test.ts 'reports a foreign target' und test/project-skills/consent.test.ts.
- [x] Every bundled skill folder except `oxolotl` carries the prefix `oxo-`, and every reference to a bundled skill uses the new name
  - evidence: skills/ enthält oxolotl und oxo-*; .oxolotl/oxolotl.json, Pipelines und Skill-Texte nutzen die neuen Namen; test/project-skills/has-bundled-skill.test.ts und test/skills/skill.test.ts.
- [x] A removal action in the views and in the CLI deletes exactly the files oxolotl installed and leaves every other file in the skill folders
  - evidence: oxo skills remove und Settings → Skills → Remove skills nutzen planProjectSkills(remove) und löschen nur nicht geänderte Ledger- oder Legacy-Dateien; test/cli/init.test.ts behält personal.md und die geänderte SKILL.md.
- [x] `oxo init` lists every path it wrote
  - evidence: oxo init gibt Wrote/Installed je Pfad und written im JSON aus; nach 2417185 nennt auch der Abbruch bei Skill-Konflikt die schon geschriebenen Starter-Pipelines (test/cli/init.test.ts).
- [x] The README names the install step, the confirmation and the removal action
  - evidence: README.md, First run, nennt Install and start mit Bestätigungsdialog, oxo init, Settings → Skills → Remove skills und oxo skills remove.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_17ed8ada3538 catalog-review/010-skill-consent build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 240291 tokens | Output: 57669 tokens | Cache: 21610624 tokens | Cost: not available (agent did not report costs) | Duration: 2627406 ms | User messages: 3
- task_ff496e317455 catalog-review/010-skill-consent review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 32 tokens | Output: 9856 tokens | Cache: 1103897 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 658467 ms | User messages: 0
<!-- end-report:end -->
