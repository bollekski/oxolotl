---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
built: 96ad1ff9edb59e6bb60d35de7fc648e4807bba2b
verified: 02f783f35f3322321d6ba2e745edad8a1d8810a7 review-codex
---
# oxolotl keeps the task graph of a runner that only supervises agents

## Goal
For a runner that only starts agents, oxolotl itself answers the facade's task commands from a
run store, with the same semantics Orca shows, and a coordinator waits for its workers like on
Orca: it learns when a worker finished, failed, asks or is blocked, without polling by hand.

## Context
- A Logic component shared by every such runner (not inside an adapter), with a Data component
  for the run store in the project (proposal: JSON under `.oxolotl/` or git-ignored state dir;
  the builder picks and records it in `docs/components.md`).
- Semantics from `docs/orca-facts.md` "Coordinator runs": `pending`/`ready`/`dispatched`/
  `completed`/`failed`; a task whose dep failed stays pending; tasks added by advance join the graph.
- Measured waiting and state answers of herdr: story 010. A worker that ends its turn without
  finishing its task must not leave the run waiting forever. `blocked` is a question to the user,
  not completion and not failure.
- Tested against a fake runner of primitives (start agent, prompt, state); no real runner yet.
- Design: deliberately without design (no visible change).

## Acceptance criteria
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
