---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
built: 96ad1ff9edb59e6bb60d35de7fc648e4807bba2b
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
  - evidence: `test/logic/runner-contract.ts` runnerContract (create, ready tasks, start, complete, fail, dep failed keeps pending, added tasks, wait) passes for runner.orca on the stateful `test/fake-orca/run-state.mjs` and for task-graph on `test/logic/fake-agent-sessions.ts`, run by `test/logic/runner-contract.test.ts`; npm run verify green at 1474a3e
- [x] `npm run verify` runs the suite for every runner adapter in `src/logic/runner.*`, so a new adapter without it fails
  - evidence: `test/logic/runner-contract.test.ts` "runs the suite for every runner adapter in src/logic/runner.*" compares the folders runner.* (without runner.contract) with the registered subjects, so a new adapter without a subject fails npm run verify
- [x] A run's graph survives a restart of the process: a second process answers the same ready tasks and states
  - evidence: `test/logic/task-graph.test.ts` "answers the same ready tasks, states and sessions from a second process" spawns `test/logic/task-graph-process.ts` with node on the same JSON run store
- [x] Starting a task records the worker's session in the run store, so usage and user messages can find it later
  - evidence: `test/logic/task-graph.test.ts` "starts the worker in the run's worktree with the task's brief and records its session": workerSessions answers the session after the task completed (StoredTask.session in `src/data/run-store.contract`)
- [x] With fake primitives, `oxo run wait` returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON answer
  - evidence: `test/logic/task-graph.test.ts` "returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON of oxo run wait": waitForWorkers with FakeAgentSessions, rendered by renderRunWaitJson of `src/host/cli/run.ts`; the CLI composes the task graph only with the runner of story 080
- [x] A worker whose session ends without finishing its task marks the task failed with a reason naming the session
  - evidence: `test/logic/task-graph.test.ts` "fails the task of a worker whose session ended without finishing it, naming the session" (`src/logic/task-graph/news.ts` endedNews)
- [x] After lost events the wait rebuilds the state from a fresh read and loses no finished task
  - evidence: `test/logic/task-graph.test.ts` "loses no finished task when the runner drops its news while the coordinator waits" and "finds an ended session from a fresh read after dropped news": each wait round reads the session states afresh and catches SessionNewsLost
