---
type: story
blocked_by: [portable-views/090-herdr-host]
---
# The herdr app shows the pipelines natively

## Goal
A user of the herdr app works with oxolotl's pipelines in the oxolotl pane, with the same
content and actions as in Orca's editor.

## Context
- Pane, connection to the facade and view switch: story 090. Facts: story 010.
- The view uses the facade's requests and events of the HTML view, its texts and, where story 010
  allows, its view model; only the rendering is new.
- Design: the HTML view `src/host/plugin-ui/pipelines/` is authoritative for structure, states and texts; the look comes
  from the herdr app's theme and shipped mods (feature spec).

## Acceptance criteria
- [ ] The project's pipelines and their steps show as in the HTML view
- [ ] A change made in the view is written to the project's pipeline files like the HTML view does
- [ ] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
- [ ] `docs/live-check/portable-views-130-native-pipelines.md` lists the click steps in both languages and in a light and a dark theme
