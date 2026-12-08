---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: 8cdf12863d72f0f59e2b92127ac0a83bde7c8467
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
  - evidence: Checked at f7e3921: views/pipelines.js sends pipelines.setups and pipelines.save like the HTML view; test/herdr-app/pipelines-view.test.ts passes; builder saw a saved model in .oxolotl/steps/build.md.
- [x] Project and agent settings show and change as in the HTML view and hold after a restart of the app
  - evidence: Checked at f7e3921: views/settings.js uses bridge/settings.js and the HTML settings requests; test/herdr-app/settings-view.test.ts passes; builder saw the saved agent model after an app restart.
- [x] The section "Appearance" does not show: theme and language come from the herdr app
  - evidence: test/herdr-app/settings-view.test.ts "has no group Appearance" passes at f7e3921.
- [x] Starting a single session with agent, model and effort opens the agent in a new terminal of the space
  - evidence: views/start.js sends session.launch; sessions.ts takes herdr.space or the served oxo.space, so the session opens as a tab of the space; test/plugin-worker/start.test.ts keeps a session that another workspace of its folder lists; test/herdr-app/start-view.test.ts passes. Builder's earlier live start used a stand-in agent; no live start was repeated after the fix.
- [x] A failed start shows the error with the next step and keeps the inputs
  - evidence: Checked at f7e3921: start.js start() keeps the form and calls form.fail with the cause; test/herdr-app/start-view.test.ts passes; builder saw Not started with cause and next step.
- [x] Each of the three views shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: Checked at f7e3921: the three views go through load.js and form-data.js; empty states reachable (test/ui-facade/compose.test.ts, test/plugin-ui/editor-head.test.ts "explains a project without a pipeline"); keys in test/herdr-app/form-keys.test.ts; all pass. Loading and keys were not seen in the app.
- [x] `docs/live-check/portable-views-130-native-forms.md` lists the click steps of the three views in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-130-native-forms.md at f7e3921 lists the steps of the three views in both languages and in light and dark.
