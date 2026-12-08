# Run report of portable-views/070-agent-activity-hooks

<!-- end-report:start -->
## End report

The map's focus badges come from oxolotl's own agent hooks

- Run: run_04ef3763c40a
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `oxo init` sets up the activity hook for claude and codex next to the read hook; a hook whose agent lacks hooks is listed as missing, not faked
  - evidence: test/cli/init.test.ts covers Claude read/activity, Codex activity, missing hooks and updating an existing registration. A temporary project also ran the generated commands with Orca’s Electron runtime and no npm hook binaries.
- [x] In Orca, the map's focus badges appear for claude and codex as before, with `agent.tool.after` no longer subscribed
  - evidence: test/plugin-worker/live.test.ts reports native Claude and Codex hook payloads through the built hook, receives focus.changed and reads the item focus from work.live against a fake Orca host. test/architecture/session-observation.test.ts checks the old subscription is absent. The generated commands also ran on the installed Orca Electron runtime. The live editor and agent hook trust prompts were not exercised.
- [x] A failing hook leaves the agent's turn untouched; a test checks the hook exits 0 and reports the failure on stderr
  - evidence: test/agent-hooks/activity-hook.test.ts invokes the built hook with invalid JSON, missing tool input, no terminal and an unwritable state folder. Every case asserts exit 0, empty stdout and a diagnostic on stderr.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_e66e5728f3cf portable-views/070-agent-activity-hooks claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 96 tokens | Output: 60140 tokens | Cache: 7046183 tokens | Cost: 4.2133286 USD | Duration: 824619 ms | User messages: 0
- task_dbb4b49dfe76 portable-views/070-agent-activity-hooks review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 92248 tokens | Output: 14013 tokens | Cache: 2894976 tokens | Cost: not available (agent did not report costs) | Duration: 399440 ms | User messages: 0
<!-- end-report:end -->
