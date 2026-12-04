# Changelog

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Record every project configuration schema or CLI JSON change here with its
migration instructions.

## [Unreleased]

### Changed

- The runs page reads every run's status at once again instead of only the
  selected run's, so each row shows its state without a click.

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
