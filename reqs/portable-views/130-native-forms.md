---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: 33c83abf51ac5f8d4504dd9544bbd658b996aa47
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
- [x] The project's pipelines and their steps show as in the HTML view, and a change made in the view is written to the project's pipeline files like the HTML view does
  - evidence: test/herdr-app/pipelines-view.test.ts; live in an isolated herdr-app 0.1.21: coordinator and steps shown, a saved model written to .oxolotl/steps/build.md
- [x] Project and agent settings show and change as in the HTML view and hold after a restart of the app
  - evidence: test/herdr-app/settings-view.test.ts; live: project groups shown, the saved agent model still shown after an app restart; operator actions that change settings not run live
- [x] The section "Appearance" does not show: theme and language come from the herdr app
  - evidence: test/herdr-app/settings-view.test.ts "has no group Appearance"; live screenshots of the settings view in German and English
- [x] Starting a single session with agent, model and effort opens the agent in a new terminal of the space
  - evidence: live: session started from the view with agent claude, model opus, effort high (local stand-in agent) in a new tab of the space; terminal labelled herdr.space; test/herdr-app/start-view.test.ts
- [x] A failed start shows the error with the next step and keeps the inputs
  - evidence: live: with the server ended, Not started showed cause and next step and kept all inputs; test/herdr-app/start-view.test.ts
- [x] Each of the three views shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: empty is reachable in all three views: test/ui-facade/compose.test.ts, test/plugin-ui/editor-head.test.ts "explains a project without a pipeline"; native Pipelines empty state seen live in a second herdr-app 0.1.21, Settings and Start empty states before; content and error seen live. Loading has steps in docs/live-check/portable-views-130-native-forms.md and was not seen; keyboard is unit-tested (test/herdr-app/form-keys.test.ts) and was not pressed in the app; the HTML empty state was not seen in Orca
- [x] `docs/live-check/portable-views-130-native-forms.md` lists the click steps of the three views in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-130-native-forms.md
