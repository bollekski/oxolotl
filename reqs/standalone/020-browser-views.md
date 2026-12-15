---
type: story
blocked_by: [standalone/010-transport-and-tokens, portable-views/080-local-server]
review: required
---
# `oxo ui` serves the views to a browser

## Goal
A user opens oxolotl's views in a browser without Orca: `oxo ui` serves the bundle next to the
UI facade and prints the link.

## Context
- Binding, token, theme and language: feature spec "Decisions". The server of
  `portable-views/080` knows the project folder, keeps UI state and settings in files and
  reports neither optional capability.
- The section "Appearance" is new UI in the settings view.
- Design: `docs/designs/standalone/020-browser-views/` (section "Appearance"; to be drawn with
  the user); every other view as in Orca.

## Acceptance criteria
- [ ] `oxo ui` in a project prints a link with the token; opening it shows the requirements, runs and settings of that project, and a run started there appears in `oxo`'s run list
- [ ] With no override, the views show dark when the system is dark and German when the browser's first language starts with `de`, else English
- [ ] Choosing light, dark, German or English under "Appearance" changes the views at once and holds after a restart of `oxo ui`; under Orca and in the herdr app the section does not show
- [ ] With a named address of a private network the server listens there and nowhere else
- [ ] `docs/live-check/standalone-020-browser-views.md` lists the click steps in both languages and themes
