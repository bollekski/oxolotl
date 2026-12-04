---
type: story
review: required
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
- [ ] The head is one bar: back button and breadcrumbs, on Work the view switch Map/List, the tabs Work and Runs, and a gear button, in the order of the draft
- [ ] The tab Runs shows the number of runs as in the draft
- [ ] The gear opens Settings and shows it pressed; Settings lists the sections Project, Stages, Gates, Skills and Pipelines, and Pipelines shows today's Pipelines page
- [ ] The selected tab carries an underline in `--orca-primary`; every color of the head comes from `var(--orca-*)`
- [ ] Below 640 CSS pixels the back button, the last breadcrumb and the view switch move below the tabs, the view switch shows icons with labels for assistive technology, and at 320 pixels nothing overflows horizontally
- [ ] A stored page `pipelines` opens Settings at Pipelines, a stored `map` or `list` opens Work in that view, covered by a test
- [ ] Tabs, view switch, gear and sections work by keyboard with a visible focus ring, as `.claude/rules/ui.md` requires
- [ ] Every new text is in `en.ts` and `de.ts`
- [ ] `docs/live-check/app-shell-010-head-and-pages.md` names the click steps in English and German, in a light and a dark theme, at 1280, 900 and 320 pixels
- [ ] `npm run verify` passes
