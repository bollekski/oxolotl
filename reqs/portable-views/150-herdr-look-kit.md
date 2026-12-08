---
type: story
blocked_by: []
review: required
built: 16fc230fb812e51b5cf1152114cf75db95fb561e
verified: 1707827119811e72e9d979f0ccceb473df417b06 review
---
# The herdr app mod draws from one kit on the gpui-kit guide's scales

## Goal
The oxolotl pane in the herdr app looks like a native herdr panel: one head row as the app shell
draft draws it, Lucide icons, and every length, type size and color from one kit in `ui.js`
that follows the gpui-kit design guide (user, 2026-12-08: "we follow the guide").

## Context
- Rule and guide: `.claude/rules/ui-herdr-app.md` (section "Look") and `docs/herdr-ui-guide.md`
  (scales, color roles, controls, review checklist).
- Today (shot 2026-12-08): two stacked tab rows (Work/Runs/Settings/Start, then Map/List), a
  connection line and a title that repeats the tab; no icon; hand-set pixel values in every view;
  the main button is a white pill; Idea/Bug/Debt in the capture form look disabled.
- The head follows the app shell draft and the Orca editor's head `src/host/plugin-ui/editor-head.ts`:
  breadcrumb at the leading edge; Map/List as one segmented control with icons; Work and Runs as
  tabs; the "waiting for you" button; settings behind a gear icon. The connection state moves out
  of the content (for example a dot with tooltip in the head).
- `ui.js` already holds the shared blocks (`button`, `listRow`, `textField`, `choiceField`,
  the four state notes). herdr's shipped mods show the patterns: rows and state badges in
  `~/.config/herdr-app/mods/sheet-side/agents.js`, icons via `svg()` from
  `~/.config/herdr-app/mods/workspace-chrome/*.svg`.
- Lucide is ISC-licensed; ship the icons the mod uses as SVG files in the mod folder.
- Design: `docs/designs/app-shell/` with `docs/designs/app-shell/shell.html`, `docs/designs/app-shell/shell.css`, `docs/designs/app-shell/shell.js`.

## Build clarification
The run coordinator confirmed the draft's responsive layout: one row from 640 px, two
rows in the same head below 640 px, and no repeated heading or connection line below it.

## Acceptance criteria
- [x] `ui.js` names the spacing scale 2/4/8/12/16/24/32, the type sizes 12/14/16 and the radius tiers once, and offers head, section, row, badge, button (primary, default, ghost, icon) and icon blocks built on them
  - evidence: ui.js names space (2/4/8/12/16/24/32), type (12/14/16) and radius (sm/md/lg) once and exports head, headRow, section, row, badge, control (primary, default, ghost, icon) and icon. Review fix: the last literal view indents now use the kit's spacing.
- [x] The pane shows one head row as the app shell draft draws it, and no line or title above the content repeats the head
  - evidence: Shots content-wide/narrow in /tmp/oxo-150/shots/ show one head (one row from 640 px, two rows below in the same head) with breadcrumb, segmented Map/List, Work/Runs, waiting bell, play, gear and the connection dot; the body begins with the view.
- [x] Every icon the mod draws is a Lucide SVG in the mod folder, drawn with `svg()` and tinted from `theme()`
  - evidence: All 16 glyphs are Lucide SVGs with the ISC license in src/host/herdr-app/mod/icons; the only svg() call is icon() in ui.js, tinted by a theme role; no text glyph serves as an icon.
- [x] A test under `test/architecture/` fails when a file under `src/host/herdr-app/mod/views/` passes a number literal to a length, size or radius method, and names the file and line
  - evidence: test/architecture/herdr-look.test.ts reports file:line for a literal passed to a length, size or radius method, now also inside a conditional or a sum; with the pre-fix views it reported list-page.js:129 and runs-compose-fields.js:96.
- [x] Shots of the head and the four states in a dark and a light theme, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-150-herdr-look-kit.md`
  - evidence: Reviewed shots in /tmp/oxo-150/shots/ (content, empty, error, loading, head; Graphite and Paper; 320 px and full width) against the checklist: selection visible without color, one primary per area, states named in text. Click steps in docs/live-check/portable-views-150-herdr-look-kit.md.
- [x] `.claude/rules/ui-herdr-app.md` names the test of the fourth criterion as the check of its "Look" section
  - evidence: The Look section of .claude/rules/ui-herdr-app.md names `npm exec -- vitest run test/architecture/herdr-look.test.ts` as its check.
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: herdr-app check passed on the mod (source over the installed bridge). npm run verify passed: typecheck, lint (1 warning, no error), 129 test files, 1706 tests.
