---
type: story
review: required
built: d5ff4246573a7fbd72a585dd8211b9d983af3dbe
verified: ede513e778178cc53235a67fa791db351636409a review
---
# Head bar with Work, Runs and a settings gear

## Goal
The user reaches every page from one head bar: Work (map or list), Runs, and Settings behind a gear, with Pipelines as a section of Settings.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts. States: `work-map`, `work-list`, `runs`, `settings`.

Changes: `src/host/plugin-ui/editor-head.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/style.ts`, `src/host/plugin-ui/settings/page.ts`, `src/host/plugin-ui/pipelines/page.ts`, `src/host/plugin-worker.contract/editor-state.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `test/plugin-ui/editor-head.test.ts`

- Today the head holds five equal tabs (`editorPages`: map, list, runs, pipelines, settings).
- The editor stores its page (`editor.saveState`); a state saved by an earlier version names `pipelines` or `list` and must still open.

## Acceptance criteria
- [x] The head is one bar: back button and breadcrumbs, on Work the view switch Map/List, the tabs Work and Runs, and a gear button, in the order of the draft
  - evidence: Review: editor-head.ts arranges back and breadcrumbs, Map/List, divider, Work and Runs tabs and gear in the draft's order in one header; editor-head.test.ts checks it.
- [x] The tab Runs shows the number of runs as in the draft
  - evidence: Review: runs/page.ts reports runs.list's total to the head also while Runs is hidden; editor-head.test.ts and runs-page.test.ts check the count, zero included.
- [x] The gear opens Settings and shows it pressed; Settings lists the sections Project, Stages, Gates, Skills and Pipelines, and Pipelines shows today's Pipelines page
  - evidence: Review: the gear sets aria-pressed; settings/page.ts lists Project, Stages, Gates, Skills and Pipelines and mounts the existing Pipelines page in its section.
- [x] The selected tab carries an underline in `--orca-primary`; every color of the head comes from `var(--orca-*)`
  - evidence: Review: style.ts underlines the selected tab with var(--orca-primary); head colors use var(--orca-*), unselected tabs a transparent border as in the draft.
- [x] Below 640 CSS pixels the back button, the last breadcrumb and the view switch move below the tabs, the view switch shows icons with labels for assistive technology, and at 320 pixels nothing overflows horizontally
  - evidence: Review: below 640 px the head grid puts tabs and gear above back, last crumb and view switch; view labels hide while aria-label keeps Map/List; the Settings nav wraps.
- [x] A stored page `pipelines` opens Settings at Pipelines, a stored `map` or `list` opens Work in that view, covered by a test
  - evidence: Review: editor-head.test.ts parses stored map, list and pipelines and checks Work map, Work list and Settings Pipelines; below 640 px a stored map opens on the list as release-1/030-map/020-map-field requires.
- [x] Tabs, view switch, gear and sections work by keyboard with a visible focus ring, as `.claude/rules/ui.md` requires
  - evidence: Review: tabs, view switch, gear and sections are buttons with arrow keys in the tablists; the global :focus-visible ring uses --orca-ring; DOM order follows the visual order at both widths.
- [x] Every new text is in `en.ts` and `de.ts`
  - evidence: Review: texts.shell in en.ts and de.ts holds the new labels; de.ts is typed by en.ts.
- [x] `docs/live-check/app-shell-010-head-and-pages.md` names the click steps in English and German, in a light and a dark theme, at 1280, 900 and 320 pixels
  - evidence: Review: docs/live-check/app-shell-010-head-and-pages.md names the click steps in English and German, light and dark, at 1280, 900 and 320 px.
- [x] `npm run verify` passes
  - evidence: Review: npm run verify passed after the fixes: build, tsc, Biome, Vitest 93 files, 1159 tests.
