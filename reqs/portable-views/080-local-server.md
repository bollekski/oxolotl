---
type: story
blocked_by: [portable-views/050-ui-facade]
review: required
built: b4eb100ec6fea8d64aed097dfe2f83cc5eaef2a9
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
  - evidence: test/cli/ui.test.ts 'listens on loopback only and prints its address and token, as JSON with --json' checks http://127.0.0.1:<port> and the token; 'prints address and token for people without --json' checks the text; the JSON is documented in docs/cli-json.md, section ui.
- [x] A request with the token answers like the facade in Orca's worker: `work.live` and a run start work, and the run appears in `oxo`'s run list
  - evidence: test/cli/ui.test.ts 'answers like the facade in a host's worker' runs the built oxo ui with the fake Orca CLI as runner: work.live answers live, runs.start starts a run, and runs.list, the run list of oxo's Runs view, lists that run. The CLI has no command that lists runs, so the run list is taken to be the facade's runs.list.
- [x] A request without the token or with a wrong one is refused with 401; a test checks it
  - evidence: test/cli/ui.test.ts 'refuses a request with %s token with 401' checks no token, a wrong token and a token without Bearer, for a request and for the event stream.
- [x] Events of the facade reach a client that keeps one connection open
  - evidence: test/cli/ui.test.ts 'sends the facade's events to a client that keeps one connection open' reads two work.changed events over one GET /events connection after work.watch.
- [x] In Orca, the status bar and every jump to an agent's terminal work as before
  - evidence: Orca's worker binds navigation and status (src/host/plugin-worker/main.ts). test/plugin-worker/status-bar.test.ts checks that host.capabilities answers both. Its status-bar cases and open-command.test.ts keep their assertions over the moved status logic. test/plugin-ui/map-jump.test.ts shows 'Show terminal' and 'To terminal' when navigation is present. Not checked live in Orca; the steps are in docs/live-check/portable-views-080-local-server.md.
- [x] With a host that reports neither capability, the map and the live view show no jump control and the facade updates no status; a test checks both
  - evidence: test/ui-facade/compose.test.ts 'a host without optional capabilities' answers host.capabilities as false/false and refuses terminal.focus. It also reads no terminal or agent for a status, not even after state changes. test/plugin-ui/map-jump.test.ts shows no jump control in the node panel or the peek when navigation is false.
