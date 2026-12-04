---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: 30f39e4171269668c81366e7489a2d5233386c47
---
# Plugin text follows the font size of Orca's file editor

## Goal
The editor's text scales with the font size and zoom the user set for Orca's file editor, so it reads like part of Orca.

## Context
Design: `docs/designs/app-shell/`, `shell.html`, `shell.css`, `shell.js`; `board.html` shows every state in each theme, language and width. The draft fixes structure, states and texts. The board's control "Editor font size" shows the intended scaling.

Changes: `src/host/plugin-ui/frame.ts`, `src/host/plugin-ui/editor.ts`, `src/host/plugin-ui/style.ts`, `docs/orca-facts.md`

- `editor.readTypography` answers `fontSize`, editor zoom included; `editor.typography.changed` reports each change and needs no capability (host API 1.6).
- Only the size is taken: `fontFamily` is the code font of the file editor; the editor's text stays in the system font.
- Sizes in `style.ts` and the page styles that should scale are relative to the base size.

## Acceptance criteria
- [x] On opening, the editor sets its base font size from `editor.readTypography`
  - evidence: editor-typography.test.ts verifies the frame calls editor.readTypography on opening and uses its 12 px result with the system font. The bundled editor also computed 12 px in Chromium.
- [x] Changing the editor font size or zoom in Orca changes the base size without reopening
  - evidence: editor-typography.test.ts verifies 12 to 16 to 17.5 px updates in the same frame and a live event winning over a pending initial read. Chromium measured 12 to 16 px in the mounted editor.
- [x] When Orca answers no typography, the editor shows 13 px and logs why
  - evidence: editor-typography.test.ts verifies 13 px and a warning that names the missing font size or host failure, and recovery on the next valid event.
- [x] At editor font size 16 the head still fits in one bar at 1280 pixels and wraps as in the draft at 320 pixels
  - evidence: Chromium rendered the bundled editor at 16 px in English and German: one head row at 1280 CSS px and two at 320 CSS px, with the tabs and gear above the breadcrumb and icon-only views, and no horizontal overflow.
- [x] `docs/live-check/app-shell-040-editor-font-size.md` names the click steps at editor font sizes 12 and 16
  - evidence: docs/live-check/app-shell-040-editor-font-size.md gives the fixture, exact 12 and 16 px steps, zoom, widths and comparisons in English and German for light and dark themes.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0: bundle, typecheck, Biome and 1169 tests in 94 files.
