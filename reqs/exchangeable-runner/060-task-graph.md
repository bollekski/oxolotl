---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
---
# oxolotl keeps the task graph of a runner without orchestration

## Goal
For a runner that only starts agents, oxolotl itself answers the facade's task commands from a
run store, with the same semantics Orca shows.

## Context
- A Logic component shared by every such runner (not inside an adapter), with a Data component
  for the run store in the project (proposal: JSON under `.oxolotl/` or git-ignored state dir;
  the builder picks and records it in `docs/components.md`).
- Semantics from `docs/orca-facts.md` "Coordinator runs": `pending`/`ready`/`dispatched`/
  `completed`/`failed`; a task whose dep failed stays pending; tasks added by advance join the graph.
- Tested against a fake runner of primitives (start agent, prompt, state); no real runner yet.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] One contract test suite runs against the Orca adapter (fake CLI) and the task graph (fake primitives) and passes for both: create, ready tasks, start, complete, fail, dep failed keeps pending, added tasks
- [ ] A run's graph survives a restart of the process: a second process answers the same ready tasks and states
- [ ] Starting a task records the worker's session in the run store, so usage and user messages can find it later
