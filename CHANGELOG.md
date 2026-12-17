# Changelog

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Record every project configuration schema or CLI JSON change here with its
migration instructions.

## [Unreleased]

### Added

- The herdr app offers Board beside List under Work. Drag cards or press Shift+Right to
  start a run, open a talk or merge a finished run. Switching views or tabs keeps the
  five-second countdown running. Closing the tab cancels a pending start.

### Fixed

- The board, the page Runs and the map show runs started with `oxo run start`, too.
  Runs started before this version stay out.
- A finished run whose branch was deleted no longer asks for a merge on the board
  and the page Runs.
- Cards on the board that need you keep their border when the theme has no warning
  color. Only a card whose agent waits for your answer has a colored, pulsing frame;
  a missing merge shows a branch symbol.

### Changed

- **Done** on the board shows this week's work; choose today's or all of it in the
  filter row.
- The board opens faster: it reads its data before you turn to it and no longer waits
  for the list of installed agents.
- Bugs on the board carry the bug icon of the list, the columns are equally tall, and
  the pipeline of a card is chosen in a menu over the board. The filter lists each
  feature under its epic.
- Dragging a card on the board leaves an empty frame at its place. The column that takes
  it lights up and shows a place of the card's height. Messages of the board float at the
  bottom right and disappear by themselves.

## [0.3.0]

### Added

- Hooks: project settings and the personal `settings.json` accept `hooks`, shell
  commands or agent sessions that react to `run.started`, `step.started`,
  `step.ended`, `user.needed`, `item.ended`, `feature.completed`, `run.ended` and
  `run.merged`. With `"wait": true` the run waits for the action. The Runs page and
  `oxo run actions <run>` show the outcomes. A project hook runs on every computer
  that starts a run of the project. Existing settings need no change.
- A companion, a second agent that watches a running session, starts from the
  window in Orca and the herdr app or with `oxo companion --session <terminal>`.
- The **Agents** menu in the header starts the operator, the companion and the
  coach. **Settings › Agents** sets agent, model and effort of each for all
  projects, and the settings show how the project evolves.
- `oxo ui` prints a link that opens the views, the map among them, in a browser.
  `--bind <ip>` serves them on one private address.
- Workers record the choices they made and the actions they leave to you.
  `oxo run points <run>` lists them, and the end report of each item names them.
- Start opens a conversation for items that wait for you (`ready-for-human`,
  `needs-info`, `needs-triage`) and for epics and features without stories. Four
  plugin settings hold the prompts.
- The model fields suggest the models of the installed agents and the effort
  levels of the chosen model. `models.json` in the personal settings folder adds
  your own.
- The operator knows what oxolotl can do for you and what differs between hosts.

### Changed

- The skill purpose `deliver` is gone, and `oxo check` reports a remaining
  mapping as `retired-deliver-skill`. Migration: remove `skills.deliver` from
  `.oxolotl/oxolotl.json` and add an agent hook on `run.ended` whose `prompt`
  starts that skill.
- Runs shows running and finished runs as cards, with the chosen run beside the
  list. Compose run is a page that previews the runs that start and reorders the
  items by dragging.
- The coach brief comes with oxolotl, so `oxo evolve` needs no
  `.oxolotl/evolution/coach.md`. A file there still replaces the bundled brief.
- `oxo verified` exits 1 while a review's objection stands. The objection stands
  until the next build, and after a fix every review runs again.
- The end report lists the changed tests of all builds of an item, and cache
  reads and writes separately for each task.
- Shaping asks whether to build before how, and plays back what it understood.
- A finished stage reads "done" instead of "reached" in the settings and in
  `oxo status`. The JSON field `reached` stays.
- The plugin from Orca's catalog brings only the files it needs, without
  oxolotl's own tests, requirements and design documents.

### Security

- The map no longer records the agents' tool calls on disk. Earlier versions
  wrote the full input of each call, with any secrets in it, to a file per
  terminal. Opening the map deletes those files.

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
- The herdr app pane replaces an `oxo ui` server that an earlier installation
  left running.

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
