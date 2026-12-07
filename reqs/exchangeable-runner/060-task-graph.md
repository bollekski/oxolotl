---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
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
- [ ] One contract test suite runs against the Orca adapter (fake CLI) and the task graph (fake primitives) and passes for both: create, ready tasks, start, complete, fail, dep failed keeps pending, added tasks, wait
- [ ] `npm run verify` runs the suite for every runner adapter in `src/logic/runner.*`, so a new adapter without it fails
- [ ] A run's graph survives a restart of the process: a second process answers the same ready tasks and states
- [ ] Starting a task records the worker's session in the run store, so usage and user messages can find it later
- [ ] With fake primitives, `oxo run wait` returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON answer
- [ ] A worker whose session ends without finishing its task marks the task failed with a reason naming the session
- [ ] After lost events the wait rebuilds the state from a fresh read and loses no finished task
