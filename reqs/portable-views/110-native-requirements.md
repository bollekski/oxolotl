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
- [ ] The tree of epics, features, stories and bugs shows with status and progress as in the HTML view
- [ ] Creating and editing an item through the view's dialogs changes the work store like the HTML view does
- [ ] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
- [ ] `docs/live-check/portable-views-110-native-requirements.md` lists the click steps in both languages and in a light and a dark theme
