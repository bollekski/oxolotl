---
type: story
blocked_by: [portable-views/050-ui-facade]
review: required
built: b4eb100ec6fea8d64aed097dfe2f83cc5eaef2a9
verified: 9aba36cb1b047aa380dcf6373d312e01276e8893 review-codex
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
- [x] `oxo ui` in a project listens on loopback only and prints its address and token; `--json` gives both, as documented in `docs/cli-json.md`
  - evidence: test/cli/ui.test.ts checks the loopback address and token in the startup JSON and human-readable output. ui-server binds 127.0.0.1 and docs/cli-json.md documents the JSON.
- [x] A request with the token answers like the facade in Orca's worker: `work.live` and a run start work, and the run appears in `oxo`'s run list
  - evidence: test/cli/ui.test.ts sends authenticated work.live and runs.start requests through the built CLI and checks the new run in runs.list. It also checks that the server accepts only its own project.
- [x] A request without the token or with a wrong one is refused with 401; a test checks it
  - evidence: test/cli/ui.test.ts checks HTTP 401 for missing, wrong and bare tokens on both a facade request and the event stream.
- [x] Events of the facade reach a client that keeps one connection open
  - evidence: test/cli/ui.test.ts receives two work.changed events on one open GET /events connection after work.watch.
- [x] In Orca, the status bar and every jump to an agent's terminal work as before
  - evidence: test/plugin-worker/status-bar.test.ts and open-command.test.ts exercise the status bar and its click through the Orca adapter. live.test.ts verifies the terminal.focus host call. test/plugin-ui/map-jump.test.ts checks that both jumps appear when the Orca capability arrives after opening. The live Orca UI was not exercised; steps are in docs/live-check/portable-views-080-local-server.md.
- [x] With a host that reports neither capability, the map and the live view show no jump control and the facade updates no status; a test checks both
  - evidence: test/plugin-ui/map-jump.test.ts checks that the node panel and live peek hide both jumps when navigation is absent. test/ui-facade/compose.test.ts checks false capabilities, refused terminal focus and no status reads even after an agent state change.
