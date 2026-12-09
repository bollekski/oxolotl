---
type: story
blocked_by: [portable-views/175-herdr-kit-motion-spike]
built: 58d553a912d27ffa72a4e63dc6add9ce217c1dba
verified: 157ffa5a1241ec24e0efa6a6be587449ea6f68b3 micha
---
# Map and list of the herdr app mod answer the pointer as the HTML views do

## Goal
Moving the pointer over a node, an agent badge or a list row shows the same response as in
oxolotl's panel in Orca.

## Context
- Today (user, 2026-12-09): neither the map nor the list reacts to hover, beyond the background
  of buttons and a few rows in `ui.js`.
- What the HTML map does on hover (`src/host/plugin-ui/map/css.ts`, lines with
  `.k-star:is(:hover…)`): the label shows the full title instead of the truncated one, a dimmed
  label rises to full opacity, the detail line under the label appears; an agent badge that
  opens a peek (`.k-agent.k-peek:hover`) fills with `muted`.
- What the HTML list does on hover (`src/host/plugin-ui/requirements/css.ts`, `.r-quiet`): a row
  shows sign, title and at most one mark; on hover or focus its id, progress and buttons
  appear in place of the mark. The row's background turns to `hover`.
- Focus by keyboard shows the same as hover (the HTML views use `:is(:hover,:focus-visible)`).
- How a row reveals children on hover: `docs/herdr-facts.md` after
  `portable-views/175-herdr-kit-motion-spike`.
- Mod files: `src/host/herdr-app/mod/views/map-field.js` (nodes, badges), `list.js`,
  `list-page.js` (rows), `ui.js` (row block). Every color from `theme()` by role.
- Design: the HTML views named above are authoritative.

## Acceptance criteria
- [x] Hovering or focusing a node shows its full title, its detail line and its label at full opacity; leaving it restores the truncated label
  - evidence: `map-field.js` starParts/label: `on_hover` sets `MapState.hover`, `MapState.caption` gives full title and detail line while lifted, label in foreground; live check `docs/live-check/portable-views-180-herdr-hover.md` steps 1–2 (not seen rendered)
- [x] Hovering an agent badge that opens a peek fills it with the theme's `muted` role and shows the pointer cursor
  - evidence: `map-field.js` signOf: `cursor_pointer` and hover fill `muted` at alpha 33 (full `muted` is herdr's secondary text color and would drown the label); live check steps 4 (not seen rendered)
- [x] Hovering or focusing a list row turns its background to `hover` and shows its id, progress and buttons in place of its mark; leaving it hides them again without shifting the next row
  - evidence: `list-page.js` listRows/isOpen: `on_hover` sets `view.hovered`, an open row shows id, progress and buttons in place of its mark, background `hover` from `line` in `ui.js`; fixed `min_h(frame.line)` keeps rows still at full width, at 320 px they wrap as the HTML list below 480 px; live check steps 5–7
- [x] Every element that reacts to hover also reacts to keyboard focus the same way
  - evidence: keyboard stop lifts a star (`MapState.lifted`) and fills its badge, whose terminal `t` opens; the selected row opens like a hovered one (`isOpen`); live check steps 3, 4, 6
- [x] A test of the map's node caption checks the full and the truncated label for the hovered and the resting state
  - evidence: `test/herdr-app/map-view.test.ts` "the caption of a star": rest, hovered, left again, keyboard
- [x] `docs/live-check/portable-views-180-herdr-hover.md` names, in German and English, light and dark, at 320 px and full width, which node, badge and row to hover and what to compare in the HTML views
  - evidence: `docs/live-check/portable-views-180-herdr-hover.md`
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: `herdr-app check` passed on the mod (installed copy with the new files, app 0.1.21); `npm run verify` passed, 1734 tests
