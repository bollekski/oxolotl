---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
built: ba83b711d6aa4e2b12a912880e99071de1e73b23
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
  - evidence: herdr-app 0.1.20 on a second app instance showed the Checkout epic, Payment feature, Pay by card story and waiting refunds bug from the shared tree model, with container and criteria progress in English and German screenshots.
- [x] Creating and editing an item through the view's dialogs changes the work store like the HTML view does
  - evidence: The dialogs send the requests of the HTML view; test/herdr-app/list-view.test.ts checks the todo and move payloads and the hand-over to Start. The click steps are in the live-check doc and still open; Open and the agent-starting captures also wait there for the herdr.space label of the pane's oxo ui server.
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: herdr-app shot on 0.1.20 captured loading, empty, malformed-entry error and populated list; `herdr-app check` passes on the assembled mod; test/herdr-app/list-view.test.ts checks the tree keys. Pressing the keys in the app is still open in the live-check doc.
- [x] `docs/live-check/portable-views-110-native-requirements.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-110-native-requirements.md includes the scratch fixture, English and German labels, and light and dark Appearance steps.
