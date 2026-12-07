---
type: story
blocked_by: [exchangeable-runner/060-task-graph]
---
# oxo run wait works on a runner without orchestration

## Goal
A coordinator on a runner without orchestration waits for its workers like on Orca: it learns when
a worker finished, failed, asks or is blocked, without polling by hand.

## Context
- Measured waiting and state answers of herdr: story 010. A worker that ends its turn without
  finishing its task must not leave the run waiting forever.
- `blocked` is a question to the user, not completion and not failure.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] With fake primitives, `oxo run wait` returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON answer
- [ ] A worker whose session ends without finishing its task marks the task failed with a reason naming the session
- [ ] After lost events (fake `events_lost`) the wait rebuilds the state from a fresh read and loses no finished task
