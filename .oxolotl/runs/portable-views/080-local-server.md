# Run report of portable-views/080-local-server

<!-- end-report:start -->
## End report

`oxo ui` serves the UI facade on loopback, as a host without optional capabilities

- Run: run_04ef3763c40a
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_8eb5b8081158 portable-views/080-local-server claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 162 tokens | Output: 82737 tokens | Cache: 15559174 tokens | Cost: 6.8504791 USD | Duration: 1446437 ms | User messages: 0
- task_6f85245a7865 portable-views/080-local-server review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 111412 tokens | Output: 13036 tokens | Cache: 5542784 tokens | Cost: not available (agent did not report costs) | Duration: 705152 ms | User messages: 0
<!-- end-report:end -->
