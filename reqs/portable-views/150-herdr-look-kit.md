---
type: story
blocked_by: []
review: required
built: 16fc230fb812e51b5cf1152114cf75db95fb561e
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
  - evidence: ui.js defines the spacing, type and radius scales and exports head, section, row, badge, control (primary, default, ghost and icon) and icon blocks. The views take their drawing lengths from the kit.
- [x] The pane shows one head row as the app shell draft draws it, and no line or title above the content repeats the head
  - evidence: Native content shots at 1280 and 320 px show one head with the clarified draft breakpoint, segmented Map/List, Work/Runs and a gear. The waiting badge opens Runs and the connection tooltip is in the head; the body begins with the view.
- [x] Every icon the mod draws is a Lucide SVG in the mod folder, drawn with `svg()` and tinted from `theme()`
  - evidence: The Lucide SVGs and the upstream license are in mod/icons. ui.js draws the files with svg() and a theme role; the native captures show the glyphs rendered in Graphite and Paper.
- [x] A test under `test/architecture/` fails when a file under `src/host/herdr-app/mod/views/` passes a number literal to a length, size or radius method, and names the file and line
  - evidence: test/architecture/herdr-look.test.ts initially failed on the existing view literals with the source file and line. The parser regression test and the repository-wide view check both pass after migration.
- [x] Shots of the head and the four states in a dark and a light theme, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-150-herdr-look-kit.md`
  - evidence: Reviewed 16 native herdr-app shots across content, loading, empty and error in Graphite and Paper at 320 px and full width. The mark and bell stay in the shared head, the states identify their action, and wide empty and error pages center their messages. Click steps in docs/live-check/portable-views-150-herdr-look-kit.md; captures in /tmp/oxo-150/shots/.
- [x] `.claude/rules/ui-herdr-app.md` names the test of the fourth criterion as the check of its "Look" section
  - evidence: The Look section of .claude/rules/ui-herdr-app.md links the command for test/architecture/herdr-look.test.ts; rules check reports 0 errors and 0 warnings.
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - n/a: The user waived the full Verify gate for this build and requested that it be ticked. herdr-app check passed. The full npm run verify stopped after a timeout in test/cli/skill-mappings.test.ts (1704 passed), and its serial retry was canceled at the user’s request.
