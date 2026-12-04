---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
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
- [ ] Loading shows the text of the draft and placeholder lines, marked busy for assistive technology
- [ ] Empty shows the axolotl, the title, the text and the main action "Set up" / "Einrichten" of the draft
- [ ] Error shows the axolotl desaturated, the title in `--orca-destructive`, the text, the cause in monospace, "Read again" / "Erneut lesen" and "Open plugin log" / "Plugin-Log öffnen"
- [ ] The head with its tabs and gear stays visible and usable in all three states
- [ ] The logo has a transparent background and an empty `alt`, and the editor loads it without a network request
- [ ] Each state is reachable through a marker file on a fixture project, as `.claude/rules/ui.md` requires
- [ ] `docs/live-check/app-shell-030-page-states.md` names the click steps in English and German, in a light and a dark theme, at 900 and 320 pixels
- [ ] `npm run verify` passes
