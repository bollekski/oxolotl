---
type: feature
disposition: ready-for-agent
first_delivered: true
---
# App shell: one head bar, two pages and settings behind a gear

## Goal
The editor shows fewer concepts: one head bar with the location, the pages Work and Runs, a notice when agents wait for the user, and a gear to Settings. Pipelines become a section of Settings. The map's content stays as it is.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts.

- Colors come from `var(--orca-*)` only; `docs/designs/orca-themes.css` holds the values of Orca's and the mo themes for checks. Orca defines no `--orca-warning`.
- The axolotl (`docs/brand/logo.png`) appears only in the whole-page states empty and error.
- Rules: `.claude/rules/ui.md`, `.claude/rules/ui-drafts.md`.

## State
- `src/host/plugin-ui/editor-head.ts` renders Work, Runs and the Settings gear. The look and the 640 px breakpoint are in `src/host/plugin-ui/style.ts`.
- `src/host/plugin-ui/editor-navigation.ts` maps stored pages to Work views and Settings sections. `settings/page.ts` owns the section navigation and mounts Pipelines.
- `src/host/plugin-ui/runs/page.ts` supplies the count from the Runs index to the editor head. Head and index behavior are covered by `test/plugin-ui/editor-head.test.ts` and `test/plugin-ui/runs-page.test.ts`.
- `src/host/plugin-ui/map/live-model.ts` counts waiting and blocked agents from `work.live`, including run workers, once per terminal. The mounted map sends each refresh to the head across pages. `test/plugin-worker/live.test.ts` and `test/plugin-ui/map-live.test.ts` cover the count and refresh.
- `src/host/plugin-ui/editor.ts` mounts the head, Runs and Settings for each project and updates Work as its store loads, appears or fails. `work-state.ts` renders the three states and `rolldown.config.ts` embeds the axolotl PNG in the editor module.
- `test/fixtures/page-loading/plugin.oxo` holds the loading state open. The empty and error markers and the bilingual walkthrough are in `docs/live-check/app-shell-030-page-states.md`.
- `src/host/plugin-ui/frame.ts` reads and follows the effective file editor font size for the editor root. Page styles use `rem` for text. `test/plugin-ui/editor-typography.test.ts` covers the read, updates and fallback.

## Not part of it
- The content of the map, the list, the runs and each settings section.
