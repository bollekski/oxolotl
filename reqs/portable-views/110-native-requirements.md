---
type: story
blocked_by: [portable-views/090-herdr-host]
review: required
built: ba83b711d6aa4e2b12a912880e99071de1e73b23
verified: f7e3921 review-opus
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
  - evidence: Checked at f7e3921: views/list.js and list-page.js render the shared tree model from bridge/list.js (src/host/plugin-ui/native/list.ts) with status and progress; builder's herdr-app 0.1.20 screenshots; test/herdr-app/list-view.test.ts passes.
- [x] Creating and editing an item through the view's dialogs changes the work store like the HTML view does
  - evidence: Checked at f7e3921: views/list-dialogs.js sends requirementRequests.capture and remove, list-page.js open and todoDone, the same facade requests as src/host/plugin-ui/requirements/; test/herdr-app/list-view.test.ts "sends a todo using the HTML form's normalization" and "sends a rename by old and new ID" pass.
- [x] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
  - evidence: Checked at f7e3921: views/list.js goes through load.js (loading, empty, error, content); live-check doc names the fixtures; test/herdr-app/list-view.test.ts tree keys and "keeps an empty initialized store distinct" pass. Keys were not pressed in the app.
- [x] `docs/live-check/portable-views-110-native-requirements.md` lists the click steps in both languages and in a light and a dark theme
  - evidence: docs/live-check/portable-views-110-native-requirements.md at f7e3921 lists the steps in English and German and in light and dark Appearance.
