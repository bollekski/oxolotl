---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: 860bc7b099e089ea02d5299a8224dce2725a0fa7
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
  - evidence: Met in code: test/herdr-app/map-view.test.ts "the agents" (badges, states, agents below a door); views/map.js asks every LIVE_EVERY_MS = 2000 ms. Measured with an agent stand-in (docs/herdr-facts.md, "The native map"). Live check with a real run is pending the fix of the missing herdr.space label on the pane's oxo ui server.
- [x] Choosing an agent focuses its terminal in the herdr app
  - evidence: Met in code: views/map.js focusTerminal sends terminal.focus from the agent row, its number key, the badge and T; map-view.test.ts covers agentAt. No click or key was sent live; the live part is pending the herdr.space label fix (live check, step 5).
- [x] Pan, zoom and selection work with mouse and keyboard as in the HTML map
  - evidence: test/herdr-app/map-view.test.ts "the field" and "the camera" (drag, zoom around a point, rest position, arrow steps, door and Esc); mouse and key wiring in views/map-field.js and map.js mapKey. Mouse and keys unchecked live (live check, steps 2 and 3).
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: Loading, empty, error and content seen live in app 0.1.21 with the fixtures of the live check; Enter reloads and the field keys are in views/map.js key(). Keys unchecked live.
- [x] `docs/live-check/portable-views-100-native-map.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-100-native-map.md: English, Deutsch, light and dark.
