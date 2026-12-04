---
type: feature
disposition: ready-for-agent
---
# App shell: one head bar, two pages and settings behind a gear

## Goal
The editor shows fewer concepts: one head bar with the location, the pages Work and Runs, a notice when agents wait for the user, and a gear to Settings. Pipelines become a section of Settings. The map's content stays as it is.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts.

- Colors come from `var(--orca-*)` only; `docs/designs/orca-themes.css` holds the values of Orca's and the mo themes for checks. Orca defines no `--orca-warning`.
- The axolotl (`docs/brand/logo.png`) appears only in the whole-page states empty and error.
- Rules: `.claude/rules/ui.md`, `.claude/rules/ui-drafts.md`.

## Not part of it
- The content of the map, the list, the runs and each settings section.
