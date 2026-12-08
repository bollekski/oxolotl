---
type: story
blocked_by: [portable-views/150-herdr-look-kit]
---
# The herdr app mod's map shows readable, labeled work

## Goal
The map in the oxolotl pane shows the same work as the map of Orca's editor, with each node
labeled and edges a reader can follow.

## Context
- Today (shot 2026-12-08, oxolotl's own work store): nodes are unlabeled dots, edges cross in a
  tangle, and the graph uses a third of the pane while the rest stays empty.
- Target look (user, 2026-12-08): the pane comes close to oxolotl's panel in Orca. Shots of that
  panel, dark theme: `map-project.png` (project, vertical), `map-feature-horizontal.png` (a feature,
  horizontal) and `map-epic-vertical.png` (an epic, vertical) in
  `docs/designs/portable-views/orca-reference/`. Where these shots and `docs/herdr-ui-guide.md` differ, the shots
  win; the guide still gives the scales.
- What these shots show and the mod lacks (herdr shot 2026-12-08): the title block (kind in small
  caps, title at display size, "x of y done · n next"); the root as a filled circle with a Lucide
  flag inside a glowing ring; nodes as rings whose fill and halo tell the state; dashed curved
  edges, the edges of next work highlighted in the accent; labels under every node, truncated with
  "…"; agent badges ("2 agents") on the node an agent works on; the agents panel at the lower
  leading corner; the graph spread over the whole pane.
- The HTML map lays out and draws nodes in `src/host/plugin-ui/map/world.ts`, `node.ts` and
  `svg.ts`; the mod's map lives in `src/host/herdr-app/mod/views/map.js`, `map-state.js` and
  `map-field.js`, its view model in `src/host/plugin-ui/native/map.ts`.
- How a mod draws nodes and curved edges: `docs/herdr-facts.md`, "Mods as UI host".
- The mod already places nodes with `layout()` of `src/host/plugin-ui/map/model.ts`, the
  layout of the HTML map (`map-state.js`). Keep that one layout; the tangle and the empty
  two thirds come from drawing and fitting, not from a missing layout library.
- herdr draws `font_semibold()` and `font_bold()` at regular weight (`docs/herdr-facts.md`):
  the title block carries its hierarchy by size and color.
- The user accepts the look by hand with the live-check file; the session checks mechanically
  and takes no shots.
- Design: `docs/designs/release-1/030-map/010-editor-list/` (`Editor.dc.html`); the HTML map view is
  authoritative where the draft is silent.

## Acceptance criteria
- [ ] The map draws the title block, the root with flag and ring, nodes as rings with state fill and halo, dashed curved edges with next work in the accent, a label under every node truncated with "…", agent badges and the agents panel at the lower leading corner
- [ ] Every node shows what the HTML map's node shows for the same item (id, title, state)
- [ ] For the same work store the mod places nodes in the same layers and order as the HTML map, checked by a test over both
- [ ] On opening, the map's fit puts every node inside the pane and spans its width or height, checked by a test of the fit
- [ ] `docs/live-check/portable-views-170-herdr-map-drawing.md` names, in German and English, the comparison of the map of oxolotl's own work store at project and feature level with `map-project.png` and `map-feature-horizontal.png`, dark and light, at 320 px and full width, with the review checklist of `docs/herdr-ui-guide.md`
- [ ] `herdr-app check` on the mod and `npm run verify` pass
