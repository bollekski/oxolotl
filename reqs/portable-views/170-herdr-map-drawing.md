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
- A layered layout library (dagre or elkjs) is pure JavaScript; whether it runs in the herdr app's
  JS runtime is not measured. Measure before you depend on it, and write the result into
  `docs/herdr-facts.md`.
- Design: `docs/designs/release-1/030-map/010-editor-list/` (`Editor.dc.html`); the HTML map view is
  authoritative where the draft is silent.

## Acceptance criteria
- [ ] Shots of the map of oxolotl's own work store at project and feature level, next to `map-project.png` and `map-feature-horizontal.png` at the same width, show the same title block, node shapes, edge style, labels and agent badges
- [ ] Every node shows what the HTML map's node shows for the same item (id, title, state)
- [ ] For the same work store the mod places nodes in the same layers and order as the HTML map
- [ ] The map fills the pane's width and height and fits the whole graph on opening
- [ ] Shots of the map of oxolotl's own work store, dark and light, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-170-herdr-map-drawing.md`
- [ ] `herdr-app check` on the mod and `npm run verify` pass
