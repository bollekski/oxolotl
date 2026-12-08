---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
---
# The herdr app shows the form views natively: pipelines, settings and start dialog

## Goal
A user of the herdr app works with oxolotl's pipelines, settings and start dialog in the oxolotl
pane, with the same content and actions as in Orca's editor.

## Context
- Pane, connection to the facade and view switch: story 090. Facts: `exchangeable-runner/010`.
- One story for the three views, because they are forms: their native inputs, selects and error
  states are built once. Together their HTML views are smaller than the map's.
- The views use the facade's requests and events of the HTML views, their texts and, where
  `exchangeable-runner/010` allows, their view models; only the rendering is new.
- Design: the HTML views `src/host/plugin-ui/pipelines/`, `src/host/plugin-ui/settings/` and
  `src/host/plugin-ui/start/` are authoritative for structure, states and texts; the look comes
  from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [ ] The project's pipelines and their steps show as in the HTML view, and a change made in the view is written to the project's pipeline files like the HTML view does
- [ ] Project and agent settings show and change as in the HTML view and hold after a restart of the app
- [ ] The section "Appearance" does not show: theme and language come from the herdr app
- [ ] Starting a single session with agent, model and effort opens the agent in a new terminal of the space
- [ ] A failed start shows the error with the next step and keeps the inputs
- [ ] Each of the three views shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
- [ ] `docs/live-check/portable-views-130-native-forms.md` lists the click steps of the three views in both languages and in a light and a dark theme
