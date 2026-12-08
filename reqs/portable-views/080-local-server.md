---
type: story
blocked_by: [portable-views/050-ui-facade]
review: required
---
# `oxo ui` serves the UI facade on loopback, as a host without optional capabilities

## Goal
A host that cannot run oxolotl's facade itself (the herdr app's mod) reaches it over HTTP: `oxo
ui` answers the facade's requests and events for the project it started in. As the first host
without status bar or terminal focus, it reports its optional capabilities, and a view hides the
controls that need a missing one.

## Context
- Token: feature spec "Decisions". Without a host adapter the server keeps UI state and settings
  in files (story 040) and reports neither optional capability; a host adapter (story 090) adds
  its own.
- Optional capabilities: navigation (focus an agent's terminal, open the editor) and status
  (status bar); feature spec "Decisions". Orca reports both, so nothing changes there.
- Serving the HTML views to a browser is feature `standalone`.
- Design: deliberately without design (CLI and HTTP only; Orca shows everything as today, a
  missing capability only removes its control).

## Acceptance criteria
- [ ] `oxo ui` in a project listens on loopback only and prints its address and token; `--json` gives both, as documented in `docs/cli-json.md`
- [ ] A request with the token answers like the facade in Orca's worker: `work.live` and a run start work, and the run appears in `oxo`'s run list
- [ ] A request without the token or with a wrong one is refused with 401; a test checks it
- [ ] Events of the facade reach a client that keeps one connection open
- [ ] In Orca, the status bar and every jump to an agent's terminal work as before
- [ ] With a host that reports neither capability, the map and the live view show no jump control and the facade updates no status; a test checks both
