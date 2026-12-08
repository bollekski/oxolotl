# Run report of portable-views/040-host-contracts

<!-- end-report:start -->
## End report

Workspaces, UI state and settings sit behind host contracts

- Run: run_b42e1cc26aab
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] In Orca, stored map settings, editor state, single sessions and plugin settings of an existing install show as before
  - evidence: test/plugin-worker/stored-state.test.ts reads legacy map.settings and sessions keys and plugin settings through activate; map-settings.test.ts checks the existing error response for invalid stored settings.
- [x] Only the Orca implementations call `workspace.list`, `workspace.readContext`, `orca.storage` or the plugin settings; an architecture test checks it
  - evidence: test/architecture/host-contracts.test.ts scans src for Orca workspace, storage and settings access outside the corresponding adapters and rejects method aliases, bracket access and destructuring in regression cases.
- [x] A file implementation keeps UI state per project folder in the user's state folder and settings in the user's config file (spec "Decisions"), and a value across a restart; a test checks both with a temporary home folder
  - evidence: test/host-contracts/user-folders.test.ts verifies project isolation, both files under a temporary home, persistence across new adapter instances, XDG overrides and concurrent writes by separate instances.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_1f23b01c8c28 portable-views/040-host-contracts claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 86 tokens | Output: 48750 tokens | Cache: 6215458 tokens | Cost: 3.7613263 USD | Duration: 738558 ms | User messages: 0
- task_a49be1408527 portable-views/040-host-contracts review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 102205 tokens | Output: 12807 tokens | Cache: 3602176 tokens | Cost: not available (agent did not report costs) | Duration: 555342 ms | User messages: 0
<!-- end-report:end -->
