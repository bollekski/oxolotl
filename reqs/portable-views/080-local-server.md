---
type: story
blocked_by: [portable-views/060-optional-capabilities]
---
# `oxo ui` serves the views to a browser

## Goal
A user opens oxolotl's views in a browser without Orca: `oxo ui` serves the bundle and the UI
facade on a local address and prints the link.

## Context
- Binding and token: feature spec "Decisions". Without a host adapter the server knows the
  project folder it started in, keeps UI state and settings in files (story 040) and reports
  neither optional capability.
- Design: the views as in Orca; colors from oxolotl's tokens with the values of
  `docs/designs/orca-themes.css`, light or dark after the browser (proposal, spec "Open").

## Acceptance criteria
- [ ] `oxo ui` in a project prints a link with a token; opening it shows the requirements, runs and settings of that project, and a run started there appears in `oxo`'s run list
- [ ] A request without the token or with a wrong one is refused with 401; a test checks it
- [ ] By default the server listens on loopback only; with a named address of a private network it listens there and nowhere else
- [ ] `docs/live-check/portable-views-080-local-server.md` lists the click steps in both languages and themes
