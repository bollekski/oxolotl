---
type: story
blocked_by: [portable-views/175-herdr-kit-motion-spike]
built: e63231d
verified: e63231d micha
---
# The herdr app mod's map lays out horizontally on a switch, and nodes glide to their new place

## Goal
The map of the herdr app mod offers the switch "Horizontal" of oxolotl's map in Orca; turning
it lets every node glide to its new place.

## Context
- Today: `src/host/herdr-app/mod/views/map-state.js` calls `model.layout(this.field, false)`;
  the mod has no switch (story 170, notes of 2026-12-09).
- The HTML map: `src/host/plugin-ui/map/controls.ts` draws the switches "Horizontal" and
  "Motion" in the map's head and saves them with `map.saveSettings`; `map.settings` reads them
  per project (`src/host/ui-facade.contract/map-settings.ts`). The mod uses the same two
  requests, so Orca and herdr share one setting.
- `layout(field, horizontal)` of `src/host/plugin-ui/map/model.ts` already lays out both
  ways. The fit of story 170 applies to the horizontal layout unchanged.
- The glide of the HTML map (`glide()` in `src/host/plugin-ui/map/svg.ts`): every node that
  moved more than 0.5 px glides from its old to its new point in 900 ms on
  `cubic-bezier(.3,.8,.2,1)`; a new node fades in over the same time; edges, waves and pulse
  stay hidden for the first 40 % and fade in after. It runs only within one level, with
  "Motion" on. Without motion the nodes jump.
- Redraw per frame: the call `docs/herdr-facts.md` names after
  `portable-views/175-herdr-kit-motion-spike`, at 24 frames per second. Compute the eased
  position in a pure function under `src/host/plugin-ui/map/` that both maps may use, with a
  test; the mod only paints it.
- Shot to compare: `docs/designs/portable-views/orca-reference/map-feature-horizontal.png`.
- Design: the HTML map and the shot above are authoritative.

## Acceptance criteria
- [x] The map's head shows the switches "Horizontal" and "Motion" with the texts of `texts.map.horizontal` and its motion text, reachable by mouse and by a mod command
  - evidence: `switches()` in `src/host/herdr-app/mod/views/map.js` draws "Horizontal" and "Motion" from `x.map.horizontal`/`x.map.motion` below the title block; keys H and M in `mapKey`; live check `docs/live-check/portable-views-190-herdr-map-horizontal.md` step 2
- [x] With "Horizontal" on, the map lays the field out with `layout(field, true)`: the goal on the trailing side, the layers from leading to trailing, as in `map-feature-horizontal.png`
  - evidence: `test/herdr-app/map-view.test.ts` "lays the field out as the HTML map's horizontal layout"; live check `docs/live-check/portable-views-190-herdr-map-horizontal.md` step 3
- [x] Both switches are read with `map.settings` on opening and saved with `map.saveSettings` on change; a switch turned in Orca shows in herdr after reopening the map
  - evidence: `readSettings()`, `takeSettings()` and `save()` in `src/host/herdr-app/mod/views/map.js` send `map.settings` on opening and on each return to the map, `map.saveSettings` on each change; live check `docs/live-check/portable-views-190-herdr-map-horizontal.md` step 5
- [x] Turning "Horizontal" with "Motion" on moves every node along the eased path in 900 ms; a test of the pure easing function checks the point at 0, 450 and 900 ms against computed values
  - evidence: `test/plugin-ui/map-glide.test.ts` "stands 0/450/900 ms after it began"; `test/herdr-app/map-view.test.ts` "with Motion on, glides every star along the eased path in 900 ms"; live check `docs/live-check/portable-views-190-herdr-map-horizontal.md` step 3
- [x] With "Motion" off, turning "Horizontal" places every node at once
  - evidence: `test/herdr-app/map-view.test.ts` "with Motion off, places every star at once"; live check `docs/live-check/portable-views-190-herdr-map-horizontal.md` step 4
- [x] The fit test of story 170 also passes for the horizontal layout at 600x420, 1600x900 and 320x420
  - evidence: `test/herdr-app/map-view.test.ts` "the rest position" with horizontal true at 600x420, 1600x900 and 320x420
- [x] `docs/live-check/portable-views-190-herdr-map-horizontal.md` names, in German and English, light and dark, at 320 px and full width, the switch to turn, the glide to watch and `map-feature-horizontal.png` to compare
  - evidence: `docs/live-check/portable-views-190-herdr-map-horizontal.md`
- [x] `herdr-app check` on the mod and `npm run verify` pass
  - evidence: `herdr-app check ~/.config/herdr-app/mods/oxolotl`: check passed; `npm run verify`: 132 files, 1751 tests passed
