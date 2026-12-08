---
type: story
blocked_by: [portable-views/090-herdr-host, exchangeable-runner/080-runner-herdr]
review: required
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

## Acceptance criteria
- [ ] The run list and a run's detail with its report show as in the HTML view
- [ ] Composing and starting a run from the view starts it on the herdr runner; it appears in `oxo`'s run list
- [ ] The view shows loading, empty, error and content, each reachable for the live check, and is operable by keyboard
- [ ] `docs/live-check/portable-views-120-native-runs.md` lists the click steps in both languages and in a light and a dark theme
