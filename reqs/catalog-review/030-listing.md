---
type: story
---
# Orca's catalog page advertises oxolotl and shows no notes for the author

## Goal
oxolotl's page in Orca's plugin directory (https://orca.dev/plugins/bollekski/oxolotl) wins a
visitor in a few seconds: a catchy description, an icon, a cover and screenshots of the views, and
no notes for the author.

## Context
- Measured on 2026-12-12 at v0.2.0: the page says "Listed with 3 notes for the author". Two notes
  say `engines.orca` must be at least `>=1.4.259`, since
  `src/logic/runner.orca/session-observation.ts` calls the host methods `terminal.list` and
  `terminal.focus`; the alternative is to guard each call with `orca.host.has(...)`. The third note
  only says host calls were checked in the first 64 files; it needs nothing.
- The page shows only the manifest's `description`, no image. Manifest format 2 offers
  (Orca's `docs/reference/plugin-manifest.md`, read 2026-12-12):
  - `icon`: square PNG or WEBP, static, at least 128×128, at most 256 KB.
  - `cover`: `{path, alt}`, 16:10 (1600×1000 recommended), PNG, JPEG or WEBP, at least 800×500,
    at most 1024 KB.
  - `screenshots`: at most 6 of `{path, alt, caption?, theme?: "light"|"dark"}`, 16:10, at least
    1280×800, up to 2560×1600, at most 1536 KB each and 8 MB together.
  - `description`: one or two sentences shown in the plugin list.
  - The catalog re-encodes the images. Another listed plugin keeps them under `assets/` of its
    repository and names them with `path` relative to the plugin root.
- The listing describes what oxolotl does in Orca (`AGENTS.md`, "Host listings").
- `docs/media/` holds map, list and runs at 1642×953, not 16:10; they may predate the current
  views. `docs/brand/logo.png` is the logo.
- The directory re-scans only on a new version tag; a pushed commit changes nothing. The tag's
  commit must carry `build/editor.ts` built from its sources (`catalog-review/020-release`,
  `scripts/publish-catalog.sh`).
- The user approves the description before it goes into the manifest, and the release (tag and
  npm), since both are public and final.

## Acceptance criteria
- [ ] `orca-plugin.json` requires `engines.orca` `>=1.4.259`, or every `terminal.list` and `terminal.focus` call is guarded with `orca.host.has`
- [ ] `orca-plugin.json` carries an `icon` from the logo that meets the size rules
- [ ] `orca-plugin.json` carries a `cover` and at least three `screenshots` with `alt` and `caption`, taken in Orca from the current views (map, list, runs, start), dark and light, each meeting the size rules
- [ ] `description` is a catchy text of one or two sentences that the user approved
- [ ] The files the manifest names are in the npm package and the tag's commit
- [ ] After a release the user approved, the catalog page shows the new version with icon, cover and screenshots and no note about `engines.orca`
