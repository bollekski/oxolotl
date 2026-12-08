# Run report of exchangeable-runner/100-session-observation-contract

<!-- end-report:start -->
## End report

Map, live view, single sessions and status bar read agent sessions through a contract

- Run: run_d852fe110113
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The map, the live view, the list of single sessions and the status bar show the same agents, states, tasks, badges, ended sessions and running run as before; their existing tests pass unchanged in their assertions
  - evidence: npm run verify passed all 1446 tests. Existing assertions in map-live, live, start, status-bar, and open-command still pass. The open map refreshes its waiting count through the worker event.
- [x] Only the Orca implementation of the contract calls `agents.list`, `terminal.list`, `terminal.read` or `terminal.focus` or subscribes to agent events; an architecture test checks it
  - evidence: test/architecture/session-observation.test.ts scans all of src/ and allows the listed host calls and agent subscriptions only in logic/runner.orca/session-observation.ts. It rejects a direct editor subscription and a terminal call in a sibling adapter file.
- [x] A fake implementation of the contract drives the live view in a test
  - evidence: test/plugin-worker/live-observation.test.ts supplies a fake SessionObservation to work.live, including the tool call that places an agent at the story, and verifies terminal preview and focus through the fake.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_0e05387fc511 exchangeable-runner/100-session-observation-contract claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 52 tokens | Output: 35724 tokens | Cache: 2634085 tokens | Cost: 2.3535424 USD | Duration: 415516 ms | User messages: 0
- task_4b1015d56223 exchangeable-runner/100-session-observation-contract review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 96733 tokens | Output: 9074 tokens | Cache: 3079552 tokens | Cost: not available (agent did not report costs) | Duration: 317080 ms | User messages: 0
<!-- end-report:end -->
