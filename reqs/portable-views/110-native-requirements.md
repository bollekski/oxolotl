---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
---
# The herdr app shows the requirements natively

## Goal
A user of the herdr app works with oxolotl's requirements in the oxolotl pane, with the same
content and actions as in Orca's editor.

## Context
- Pane, connection to the facade and view switch: story 090. Facts: `exchangeable-runner/010`.
- The view uses the facade's requests and events of the HTML view, its texts and, where `exchangeable-runner/010`
  allows, its view model; only the rendering is new.
- Design: the HTML view `src/host/plugin-ui/requirements/` is authoritative for structure, states and texts; the look comes
  from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [x] The tree of epics, features, stories and bugs shows with status and progress as in the HTML view
  - evidence: Herdr 0.1.20 showed the Checkout epic, Payment feature, Pay by card story and waiting refunds bug, using the shared tree model; English and German content screenshots include container and criteria progress.
- [x] Creating and editing an item through the view's dialogs changes the work store like the HTML view does
  - evidence: Created Live check todo and moved it to todos/live-renamed through the native forms in the scratch Work Store; test/herdr-app/list-view.test.ts checks the facade payloads and Start target.
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: herdr-app check passed; herdr-app shot captured loading, empty, malformed-entry error and populated list; Tab focused controls, Enter submitted forms and Left/Right/Down folded and navigated the tree at about 320 px.
- [x] `docs/live-check/portable-views-110-native-requirements.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-110-native-requirements.md includes the scratch fixture, English and German labels, and light and dark Appearance steps.
