---
type: story
review: required
built: d5ff4246573a7fbd72a585dd8211b9d983af3dbe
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
  - evidence: editor-head.test.ts checks the single header and controls. Chromium checks their order at 1280 and 900 CSS px.
- [x] The tab Runs shows the number of runs as in the draft
  - evidence: runs-page.test.ts checks the count from runs.list while Work is shown, including zero. Chromium shows the indexed total on the Runs tab.
- [x] The gear opens Settings and shows it pressed; Settings lists the sections Project, Stages, Gates, Skills and Pipelines, and Pipelines shows today's Pipelines page
  - evidence: Chromium opens all five sections from the gear and shows the existing pipeline selector and fields. settings/page.ts mounts the existing Pipelines editor.
- [x] The selected tab carries an underline in `--orca-primary`; every color of the head comes from `var(--orca-*)`
  - evidence: style.ts uses var(--orca-primary) for the selected tab underline and Orca theme properties for the head colors.
- [x] Below 640 CSS pixels the back button, the last breadcrumb and the view switch move below the tabs, the view switch shows icons with labels for assistive technology, and at 320 pixels nothing overflows horizontally
  - evidence: Chromium checks row positions, icon-only labels with accessible names and horizontal widths at 320 CSS px in English and German, light and dark.
- [x] A stored page `pipelines` opens Settings at Pipelines, a stored `map` or `list` opens Work in that view, covered by a test
  - evidence: editor-head.test.ts parses stored map, list and pipelines and checks their actual editor destinations at 320 CSS px.
- [x] Tabs, view switch, gear and sections work by keyboard with a visible focus ring, as `.claude/rules/ui.md` requires
  - evidence: Chromium operates the view switch, Runs tab, gear and Settings sections with the keyboard and checks a visible focus ring. The header DOM follows the visual order at both widths.
- [x] Every new text is in `en.ts` and `de.ts`
  - evidence: texts/en.ts and texts/de.ts contain the new labels. Chromium checks both languages.
- [x] `docs/live-check/app-shell-010-head-and-pages.md` names the click steps in English and German, in a light and a dark theme, at 1280, 900 and 320 pixels
  - evidence: docs/live-check/app-shell-010-head-and-pages.md lists the click steps in both languages at 1280, 900 and 320 CSS px in light and dark themes.
- [x] `npm run verify` passes
  - evidence: npm run verify passed the editor build, type check, Biome and Vitest (93 files, 1158 tests).
