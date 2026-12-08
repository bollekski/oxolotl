---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: e8b3933ea9e4817ba52cf7f413911c5547b58fda
---
# The herdr app shows the runs natively

## Goal
A user of the herdr app works with oxolotl's runs in the oxolotl pane, with the same content and
actions as in Orca's editor.

## Context
- Pane, connection to the facade and view switch: story 090. Facts: `exchangeable-runner/010`.
- The view uses the facade's requests and events of the HTML view, its texts and, where `exchangeable-runner/010`
  allows, its view model; only the rendering is new.
- Design: the HTML view `src/host/plugin-ui/runs/` is authoritative for structure, states and texts; the look comes
  from the herdr app's theme and shipped mods (feature spec).
- Cut change of 2026-12-08: the HTML runs view shows no report; the report stays with oxo show.

## Acceptance criteria
- [x] The run list and a run's detail show as in the HTML view
  - evidence: herdr-app 0.1.20 shots content-final.png and german-paper.png show the indexed run, state, time, pipeline, checkout, runner ID and ordered tasks from the HTML Runs model. Show terminal is met in code; its live check is pending the separate fix for the UI server terminal's missing herdr.space label.
- [x] Composing and starting a run from the view starts it on the herdr runner; it appears in `oxo`'s run list
  - evidence: Composed Ready story and started run_25fe04f9 through the native view. The facade index lists the run with coordinator t3, and oxo run ready run_25fe04f9 --json returned task_1 (010-ready build) from the Herdr run store.
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: herdr-app 0.1.20 shots loading.png, empty-final.png, error.png and content-final.png show all four states, narrow.png the stacked layout. Tab and Enter opened and selected in Compose, Escape returned from the reader and the composition; src/host/herdr-app/mod/views/runs.js key() consumes Tab, runs-compose.js key() Escape. herdr-app check passes on the assembled mod.
- [x] `docs/live-check/portable-views-120-native-runs.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-120-native-runs.md documents the English and German checks with Graphite and Paper, and the loading and error fixtures.
