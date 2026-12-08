---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: 4ca1b0f4c94df6009890e9932bfd040c71d328df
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
  - evidence: test/herdr-app/map-view.test.ts "the agents" (npx vitest run of map-view, tab, pane, host and runner-herdr tests at f7e3921: 103 passed); views/map.js:53 polls every LIVE_EVERY_MS = 2000 ms; live with an agent stand-in (docs/herdr-facts.md "The native map": badge on the star, state change within one poll); since fef501f the pane's server starts sessions in the pane's space, measured live (docs/herdr-facts.md line 206-214), so a run's agents land where the observation lists them
- [x] Choosing an agent focuses its terminal in the herdr app
  - evidence: views/map.js:124-140 focusTerminal sends terminal.focus from the agent row (:442), the badge (:378), T and 1-9 (:468-477); fef501f measured terminal.focus through the pane's server switching to the session's tab (docs/herdr-facts.md line 211); the map's own click was not sent live
- [x] Pan, zoom and selection work with mouse and keyboard as in the HTML map
  - evidence: test/herdr-app/map-view.test.ts "the field" (arrows, handed back at the edge) and "the camera"; mouse in views/map-field.js, keys in views/map.js mapKey; not sent live
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: builder saw loading, empty, error and content live in app 0.1.21 with the fixtures of the live check; Enter reloads (views/map.js key); left and right leave the map once no star lies on that side (test/herdr-app/map-view.test.ts "takes an arrow only while a star lies on that side"); not sent live
- [x] `docs/live-check/portable-views-100-native-map.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-100-native-map.md: English, Deutsch, light and dark (section "Themes and width"); step 3 describes leaving the map with left and right
