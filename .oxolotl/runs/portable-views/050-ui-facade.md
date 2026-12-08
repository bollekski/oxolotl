# Run report of portable-views/050-ui-facade

<!-- end-report:start -->
## End report

The request handlers become a UI facade without a product name

- Run: run_04ef3763c40a
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] In Orca, every view, request and event works as before; existing tests pass unchanged in their assertions
  - evidence: npm run verify passed 1,501 tests in 112 files. The fake Orca host exercises routing through activate(), and map-live.test.ts checks delivery of the agent state event. Existing assertions check the same behavior. The expected fixture path in record-files.test.ts follows the contract rename.
- [x] The facade imports no Host code and names no product; `test/architecture/` checks it
  - evidence: test/architecture/ui-facade.test.ts checks that the facade and its contract import only contracts and models and name no vendor, including in comments. Its fixtures reject host implementations, packages and dynamic imports with an unresolved specifier.
- [x] A test composes the facade from fakes of every contract and answers `work.live` and a run start
  - evidence: test/ui-facade/compose.test.ts supplies fake host and project contracts, starts a run with runs.start and checks that work.live returns its worker and the observed agent.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_9f383e891ec8 portable-views/050-ui-facade claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 124 tokens | Output: 67390 tokens | Cache: 10432433 tokens | Cost: 5.2553992 USD | Duration: 912391 ms | User messages: 0
- task_dacfb06a671a portable-views/050-ui-facade review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 114680 tokens | Output: 15507 tokens | Cache: 8524672 tokens | Cost: not available (agent did not report costs) | Duration: 913264 ms | User messages: 0
<!-- end-report:end -->
