---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: 4ca1b0f4c94df6009890e9932bfd040c71d328df
verified: eb07e00 review-sonnet
---
# The herdr app shows the map with its live view natively

## Goal
A user of the herdr app works with oxolotl's map with its live view in the oxolotl pane, with
the same content and actions as in Orca's editor.

## Context
- Pane, connection to the facade and view switch: story 090. Facts: `exchangeable-runner/010`.
- The view uses the facade's requests and events of the HTML view, its texts and, where `exchangeable-runner/010`
  allows, its view model; only the rendering is new.
- Design: the HTML view `src/host/plugin-ui/map/` is authoritative for structure, states and texts; the look comes
  from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [x] With a run on the herdr app, the map shows its agents, their states and focus badges, and updates within the interval of Orca's map
  - evidence: Re-checked by review-sonnet at eb07e00. test/herdr-app/map-view.test.ts and test/plugin-worker/live-observation.test.ts pass; ui-facade/live.ts now lists session agents of other workspaces of the folder; live record of the builder with an agent stand-in (docs/herdr-facts.md "The native map").
- [x] Choosing an agent focuses its terminal in the herdr app
  - evidence: Re-checked by review-sonnet at eb07e00. views/map.js focusTerminal sends terminal.focus; measured through the pane's server in docs/herdr-facts.md. The map's own click was not sent live.
- [x] Pan, zoom and selection work with mouse and keyboard as in the HTML map
  - evidence: Re-checked by review-sonnet at eb07e00. test/herdr-app/map-view.test.ts "the field" and "the camera" pass; views/map.js mapKey. Not sent live.
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: Re-checked by review-sonnet at eb07e00. views/map.js key() and mapKey hand back an arrow with no star on that side, main.js key() then switches views; map-view.test.ts "takes an arrow only while a star lies on that side" passes. States seen live by the builder; keys not sent live.
- [x] `docs/live-check/portable-views-100-native-map.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: Re-checked by review-sonnet at eb07e00. docs/live-check/portable-views-100-native-map.md: both languages, light and dark; step 3 and the agent fixture note match the code.
