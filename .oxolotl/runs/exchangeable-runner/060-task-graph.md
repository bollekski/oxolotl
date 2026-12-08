# Run report of exchangeable-runner/060-task-graph

<!-- end-report:start -->
## End report

oxolotl keeps the task graph of a runner that only supervises agents

- Run: run_d852fe110113
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] One contract test suite runs against the Orca adapter (fake CLI) and the task graph (fake primitives) and passes for both: create, ready tasks, start, complete, fail, dep failed keeps pending, added tasks, wait
  - evidence: test/logic/runner-contract.test.ts runs the same runnerContract cases from test/logic/runner-contract.ts against the Orca CLI fake and task-graph with FakeAgentSessions. Both cover create, ready, dispatch, complete, fail, failed dependencies, add and wait.
- [x] `npm run verify` runs the suite for every runner adapter in `src/logic/runner.*`, so a new adapter without it fails
  - evidence: The run facade contract coverage test compares the registered subjects with src/logic/runner.* excluding runner.contract. npm run verify runs this Vitest test and fails on an unregistered adapter.
- [x] A run's graph survives a restart of the process: a second process answers the same ready tasks and states
  - evidence: test/logic/task-graph.test.ts starts test/logic/task-graph-process.ts in a second Node process over the same JSON store and checks the ready task, both task states and the recorded session.
- [x] Starting a task records the worker's session in the run store, so usage and user messages can find it later
  - evidence: test/logic/task-graph.test.ts checks workerSessions after dispatch, after completion and from a second process. Concurrent dispatch attempts also leave exactly one launched and recorded session.
- [x] With fake primitives, `oxo run wait` returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON answer
  - evidence: test/logic/task-graph.test.ts invokes the CLI dispatcher with run wait --json and the graph backed by FakeAgentSessions. It asserts the exit code, schema version, run ID and distinct finished, failed, asking and blocked kinds.
- [x] A worker whose session ends without finishing its task marks the task failed with a reason naming the session
  - evidence: test/logic/task-graph.test.ts ends a session without a report and asserts the exact failure reason naming the session, the persisted failed state and the waiting dependent.
- [x] After lost events the wait rebuilds the state from a fresh read and loses no finished task
  - evidence: test/logic/task-graph.test.ts drops session news during wait and checks that the finished report survives and an ended session is detected from fresh state. Another case covers a finish before event subscription.

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_5a873144621c exchangeable-runner/060-task-graph claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 46 tokens | Output: 48051 tokens | Cache: 2581952 tokens | Cost: 2.5574932 USD | Duration: 752702 ms | User messages: 0
- task_5fab2eef9314 exchangeable-runner/060-task-graph review-codex (completed) | Step: review-codex | Role: verify | Agent: codex | Model: gpt-6.2-sol | Effort: medium | Input: 73854 tokens | Output: 13592 tokens | Cache: 2454016 tokens | Cost: not available (agent did not report costs) | Duration: 426421 ms | User messages: 0
<!-- end-report:end -->
