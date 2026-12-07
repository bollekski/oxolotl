# Run report of exchangeable-runner/040-facade-contract-orca

<!-- end-report:start -->
## End report

oxo run commands for the task graph, forwarded to Orca

- Run: run_68be84175780
- Ended by: Stopped by the user at a decision point
- Fix rounds: 0 of 0

### Criteria

- [x] Each new `oxo run` command is in `oxo --help` and `docs/cli-json.md` with its JSON answer and exit codes
  - evidence: The built CLI lists ready, dispatch, wait, complete, fail and ask in oxo --help. docs/cli-json.md documents their schema version 1 responses and exit codes 0, 1 and 2.
- [ ] Against a fake Orca CLI, each command sends the orchestration call measured in `docs/orca-facts.md` and maps its answer; a refusal exits 1 with Orca's code in the message
  - unmet: The fake-Orca tests cover all six calls, response mappings and propagation of refusal codes. docs/orca-facts.md still marks the facade-specific receipts for worker-start, consuming check, ask and send with --body-file - as unmeasured on a real run.
- [x] `oxo run advance` works without `--from` in an Orca terminal and exits 1 with a message naming the missing runner session outside one
  - evidence: test/cli/run.test.ts covers fix round creation without --from using a fake Orca CLI and session. The built CLI run without ORCA_TERMINAL_HANDLE exited 1 and named the missing runner session.
- [x] No contract under `src/logic/` names a terminal handle or a shell variable of a runner
  - evidence: The architecture gate scans all contracts under src/logic/ for terminal handles and runner shell variables. Direct search also found no such names or runner environment variables in the contracts.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_e6b06fd2e0f7 exchangeable-runner/040-facade-contract-orca claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 122 tokens | Output: 60746 tokens | Cache: 10543851 tokens | Cost: 5.1120434 USD | Duration: 955252 ms | User messages: 0
- task_62853039b1e6 exchangeable-runner/040-facade-contract-orca review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 105726 tokens | Output: 12180 tokens | Cache: 4739072 tokens | Cost: not available (agent did not report costs) | Duration: 599421 ms | User messages: 0
<!-- end-report:end -->
