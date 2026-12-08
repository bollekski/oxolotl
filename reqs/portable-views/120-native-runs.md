---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
built: e8b3933ea9e4817ba52cf7f413911c5547b58fda
verified: f7e3921 review-opus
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
  - evidence: Checked at f7e3921 against the cut of 2026-12-08 (HTML parity without a report): views/runs.js renders list and detail from bridge/runs.js (src/host/plugin-ui/native/runs.ts); test/herdr-app/runs-view.test.ts passes; builder screenshots content-final.png and german-paper.png.
- [x] Composing and starting a run from the view starts it on the herdr runner; it appears in `oxo`'s run list
  - evidence: views/runs-compose.js sends runs.start as the HTML view; the builder started run_25fe04f9 on the herdr runner and oxo run ready listed its task (docs/live-check/portable-views-120-native-runs.md).
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: Checked at f7e3921: runs.js and runs-compose.js show the four states and consume Tab and Escape in key(); builder screenshots loading.png, empty-final.png, error.png, content-final.png; test/herdr-app/runs-view.test.ts passes.
- [x] `docs/live-check/portable-views-120-native-runs.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-120-native-runs.md at f7e3921 covers English and German, Graphite and Paper, and the loading and error fixtures.
