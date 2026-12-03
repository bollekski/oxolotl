# Changelog

This changelog follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Record every project configuration schema or CLI JSON change here with its
migration instructions.

## [Unreleased]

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
