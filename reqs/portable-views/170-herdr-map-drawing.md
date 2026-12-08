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
- [ ] Every node shows what the HTML map's node shows for the same item (id, title, state)
- [ ] For the same work store the mod places nodes in the same layers and order as the HTML map
- [ ] The map fills the pane's width and height and fits the whole graph on opening
- [ ] Shots of the map of oxolotl's own work store, dark and light, at 320 px and at full width, pass the review checklist of `docs/herdr-ui-guide.md`; the click steps lie in `docs/live-check/portable-views-170-herdr-map-drawing.md`
- [ ] `herdr-app check` on the mod and `npm run verify` pass
