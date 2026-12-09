---
type: story
blocked_by: [portable-views/175-herdr-kit-motion-spike]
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
- [ ] Hovering or focusing a node shows its full title, its detail line and its label at full opacity; leaving it restores the truncated label
- [ ] Hovering an agent badge that opens a peek fills it with the theme's `muted` role and shows the pointer cursor
- [ ] Hovering or focusing a list row turns its background to `hover` and shows its id, progress and buttons in place of its mark; leaving it hides them again without shifting the next row
- [ ] Every element that reacts to hover also reacts to keyboard focus the same way
- [ ] A test of the map's node caption checks the full and the truncated label for the hovered and the resting state
- [ ] `docs/live-check/portable-views-180-herdr-hover.md` names, in German and English, light and dark, at 320 px and full width, which node, badge and row to hover and what to compare in the HTML views
- [ ] `herdr-app check` on the mod and `npm run verify` pass
