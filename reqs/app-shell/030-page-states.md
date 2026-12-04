---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: ceaf0d233603c48ef6d7ff5736c3ec9ab0bac9f3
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
  - evidence: work-state.ts renders the draft status in both locales and five decorative lines in an aria-busy region.
- [x] Empty shows the axolotl, the title, the text and the main action "Set up" / "Einrichten" of the draft
  - evidence: work-state.ts renders the embedded axolotl, both draft strings and the Set up operator action; Orca work.list returned not-set-up on the empty fixture.
- [x] Error shows the axolotl desaturated, the title in `--orca-destructive`, the text, the cause in monospace, "Read again" / "Erneut lesen" and "Open plugin log" / "Plugin-Log öffnen"
  - evidence: work-state.ts and style.ts render both draft translations, the desaturated logo and themed error with a monospace cause; Orca work.list returned the fixture file error and plugin.log returned that error in the actual worker log.
- [x] The head with its tabs and gear stays visible and usable in all three states
  - evidence: editor.ts mounts one head for every work state; editor-head.test.ts exercises the Work, Runs and Settings controls with the work states active.
- [x] The logo has a transparent background and an empty `alt`, and the editor loads it without a network request
  - evidence: editor-bundle.test.ts verifies the original RGBA PNG is embedded as a data:image/png URL; its alpha spans 0 to 255 and work-state.ts sets alt to the empty string.
- [x] Each state is reachable through a marker file on a fixture project, as `.claude/rules/ui.md` requires
  - evidence: page-loading/plugin.oxo holds Loading; without-settings/plugin.oxo and settings-error/plugin.oxo return not-set-up and error over the deployed Orca worker bridge.
- [x] `docs/live-check/app-shell-030-page-states.md` names the click steps in English and German, in a light and a dark theme, at 900 and 320 pixels
  - evidence: docs/live-check/app-shell-030-page-states.md gives fixture commands and checks in both languages and themes at 900 and 320 CSS pixels.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 with TypeScript, Biome, 93 test files and 1165 tests passing.
