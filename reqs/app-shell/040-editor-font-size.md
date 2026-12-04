---
type: story
blocked_by: [app-shell/010-head-and-pages]
review: required
built: 30f39e4171269668c81366e7489a2d5233386c47
verified: 774fbeecb97935b18d11de1888cd7e5d03ea40c5 review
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
  - evidence: Review: editor.ts calls followEditorFontSize(document.documentElement.style) at load; frame.ts sets the root size from editor.readTypography and style.ts sizes body text in rem. editor-typography.test.ts passes.
- [x] Changing the editor font size or zoom in Orca changes the base size without reopening
  - evidence: Review: frame.ts subscribes to editor.typography.changed before the initial read and applies each zoom-adjusted size to the root; tests cover 12, 16 and 17.5 px and a change racing the read.
- [x] When Orca answers no typography, the editor shows 13 px and logs why
  - evidence: Review: frame.ts falls back to 13px with a console warning naming a missing method, an unusable answer or a host failure; tests cover null and a failing call.
- [x] At editor font size 16 the head still fits in one bar at 1280 pixels and wraps as in the draft at 320 pixels
  - evidence: Review: head grid rows use auto/minmax heights and the 640 px breakpoint matches the draft's max-width 639px, so 16 px text keeps one row at 1280 and two at 320; builder's Chromium measurement in English and German confirms it.
- [x] `docs/live-check/app-shell-040-editor-font-size.md` names the click steps at editor font sizes 12 and 16
  - evidence: Review: docs/live-check/app-shell-040-editor-font-size.md gives fixture, 12 and 16 px steps, zoom, both widths, both themes, English and German.
- [x] `npm run verify` passes
  - evidence: npm run verify exited 0 in review: bundle, tsc, Biome and 1169 tests in 94 files.
