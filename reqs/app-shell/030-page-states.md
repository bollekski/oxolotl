---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: ceaf0d233603c48ef6d7ff5736c3ec9ab0bac9f3
verified: 6e7f4ef1134f3462f025da8354e5f887f92bf165 review
---
# Whole-page states with the axolotl

## Goal
When the work store is loading, missing or unreadable, the editor says so in the page under the head, with the axolotl in the empty and the error state.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts. States: `loading`, `empty`, `error`.

Changes: `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/style.ts`, `src/host/plugin-ui/texts/en.ts`, `src/host/plugin-ui/texts/de.ts`, `docs/brand/logo.png`, build config that bundles the logo

- Today these states replace the map and list pages (`t-work-state` in `editor.ts`). The head stays in every state; Runs and Settings stay reachable.
- The logo must reach the HTML frame of the custom editor; how Orca serves a file of the plugin to its frame is to be found out and recorded in `docs/orca-facts.md`.

## Acceptance criteria
- [x] Loading shows the text of the draft and placeholder lines, marked busy for assistive technology
  - evidence: work-state.ts loadingWork renders the draft text in en and de with five placeholder lines in an aria-busy region; reviewed at d146fbf.
- [x] Empty shows the axolotl, the title, the text and the main action "Set up" / "Einrichten" of the draft
  - evidence: work-state.ts emptyWork renders the embedded axolotl, the draft title and text and the main action Set up / Einrichten for not-set-up; reviewed at d146fbf.
- [x] Error shows the axolotl desaturated, the title in `--orca-destructive`, the text, the cause in monospace, "Read again" / "Erneut lesen" and "Open plugin log" / "Plugin-Log öffnen"
  - evidence: work-state.ts unreadableWork and style.ts render the grayscale logo, the title in t-danger, the draft text, the cause in monospace, Read again / Erneut lesen and Open plugin log / Plugin-Log öffnen.
- [x] The head with its tabs and gear stays visible and usable in all three states
  - evidence: editor.ts mounts one head above the work-state page; editor-head.test.ts drives Work, Runs and Settings while showWorkViews(false).
- [x] The logo has a transparent background and an empty `alt`, and the editor loads it without a network request
  - evidence: editor-bundle.test.ts checks the RGBA PNG embedded as data:image/png in build/editor.ts; work-state.ts logo sets alt to the empty string.
- [x] Each state is reachable through a marker file on a fixture project, as `.claude/rules/ui.md` requires
  - evidence: Markers test/fixtures/page-loading/plugin.oxo (loading), without-settings/plugin.oxo (empty) and settings-error/plugin.oxo (error) sit in each fixture root.
- [x] `docs/live-check/app-shell-030-page-states.md` names the click steps in English and German, in a light and a dark theme, at 900 and 320 pixels
  - evidence: docs/live-check/app-shell-030-page-states.md gives the steps in English and German, light and dark theme, at 900 and 320 CSS pixels.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 at d146fbf: tsc, biome, 93 test files and 1165 tests passed.
