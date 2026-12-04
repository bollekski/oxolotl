---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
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
- [ ] On opening, the editor sets its base font size from `editor.readTypography`
- [ ] Changing the editor font size or zoom in Orca changes the base size without reopening
- [ ] When Orca answers no typography, the editor shows 13 px and logs why
- [ ] At editor font size 16 the head still fits in one bar at 1280 pixels and wraps as in the draft at 320 pixels
- [ ] `docs/live-check/app-shell-040-editor-font-size.md` names the click steps at editor font sizes 12 and 16
- [ ] `npm run verify` passes
