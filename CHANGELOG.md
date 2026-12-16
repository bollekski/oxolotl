# Changelog

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Record every project configuration schema or CLI JSON change here with its
migration instructions.

## [Unreleased]

### Added

- Project settings and the personal `settings.json` accept `hooks`: commands that
  react to `run.started`, `item.ended` and `run.ended`. `oxo run actions <run>`
  lists their outcomes. A project hook runs commands on every computer that
  starts a run of the project. Existing settings need no change.

### Changed

- The plugin from Orca's catalog brings only the files it needs, without
  oxolotl's own tests, requirements and design documents.

### Fixed

- An id can no longer contain a name with a leading dash, so no command reads an
  id as an option. `oxo add` and `oxo move` refuse such an id. `oxo check`
  reports a local file with such a name as `invalid-record`, and the work store
  excludes it: rename the file or folder.
- `oxo check` reports a local item below a parent whose type does not allow it
  as `invalid-parent`, as it does for issues: move the item.
- On Windows, setup and starts work again after the skills were installed.
  `.oxolotl/installed-skills.json` records its paths with `/` on every
  platform; records that 0.2.1 or earlier wrote with backslashes stay readable
  and need no migration.
- On Windows, a run finds its agents' sessions when Git writes the checkout's
  path with `/` and the agent with backslashes.
- On Windows, `oxo ui` answers a client that names the project folder with
  backslashes.
- `oxo debts --path` takes a file that does not exist yet when the working
  directory is reached through a symlink or a Windows short name.
- In the herdr app and in the browser, messages name that host, its runner and
  its settings file instead of Orca and its plugin settings.

## [0.2.1]

### Added

- Orca's plugin catalog shows an icon, a cover and screenshots of the map,
  the list, the dependencies, the Start dialog and Compose run.
- Setup guides adopting an existing project.

### Changed

- The manifest requires Orca 1.4.259 or later, which provides the terminal
  methods the Orca runner calls.
- `oxo check` no longer warns about more than ten criteria on delivered work.

## [0.2.0]

### Added

- The herdr app as a second host: an oxolotl pane in the app's space with the
  requirements list, runs, pipelines, settings and start views, listed in the
  app's mod gallery.
- A herdr runner that starts and supervises the agents of a run, next to the
  Orca runner, behind one run facade (`oxo run` task, wait and answer
  commands).
- `oxo ui` serves oxolotl's views on loopback with a token.
- The operator skill, started from the editor head, and one stage skill for
  every project stage.
- Setup opens with what you want to achieve; `/oxo-setup factory` configures
  automated runs: agents, skill mapping, test globs and coaching.
- The Start dialog picks each pipeline role's agent.
- `oxo skills remove` and **Settings → Skills → Remove skills** remove the
  installed skills and keep edited and personal files.

### Changed

- oxolotl asks before it installs, updates or removes bundled skills, lists
  every target path, and stops at a file it did not install. It records the
  files it installed in `.oxolotl/installed-skills.json`.
- Bundled skill folders except `oxolotl` carry the prefix `oxo-`. On the next
  install oxolotl offers to remove the folders under their old names.
- The runs page reads every run's status at once again instead of only the
  selected run's, so each row shows its state without a click.
- The status bar shows only the focused project's run.
- Project settings accept `decisionPreference`, `tests`, `evolution` and
  `autonomy`; existing settings need no change.

### Fixed

- The status-bar item opens the editor when Orca's window does not list the
  focused workspace.
- On Linux oxolotl calls Orca's CLI as `orca-ide`, since `orca` is the
  screen reader.
- `oxo` runs in Codex's sandbox.

## [0.1.2]

### Changed

- The Orca plugin reads runs, tasks and agents through the host instead of
  starting Orca's CLI, and shares these reads in one cache per project runner.
  The map, the runs page and the status bar load faster.
- Ended runs stay in the run index and keep their final tasks; a run with a
  closed coordinator and no worker at work counts as ended.
- The runs page shows the terminal action only while a run's coordinator is
  open, and loads a run's status when you select it.

## [0.1.1]

### Added

- A pushed release tag `vX.Y.Z` publishes that version on npm from GitHub
  Actions.

### Fixed

- The Git tree holds no symlinks, so Orca's community plugin catalog accepts it.

## [0.1.0]

### Added

- Initial release of oxolotl.
- Project settings now carry `"schemaVersion": 1`. For an existing
  `.oxolotl/oxolotl.json` with a missing version or version 0, add or set this
  field at the top level and keep the other settings. Run `oxo check` to verify
  the migration.

### Changed

- `oxo check --json` includes a `project-settings-schema-version` finding for a
  missing or unsupported project settings schema version. The JSON structure and
  its own schema version stay the same.
