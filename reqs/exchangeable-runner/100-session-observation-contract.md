---
type: story
blocked_by: [exchangeable-runner/030-agent-catalog]
---
# Map and live view read agent sessions through a contract

## Goal
Which agents work where, in which state and on which task, reaches the map and the live view
through a contract, so a second runner can feed them.

## Context
- Today `src/host/plugin-worker/live.ts`, `map-handlers.ts` and `workspace.ts` call Orca's host
  API (`agents.list`, `terminal.read`, `terminal.focus`, `agent.status.changed`,
  `agent.tool.after`).
- The Orca implementation keeps using the host API inside the worker; only its place changes.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] The map and the live view show the same agents, states, tasks and badges as before; their existing tests pass unchanged in their assertions
- [ ] Only the Orca implementation of the contract calls `agents.list`, `terminal.read`, `terminal.focus` or subscribes to agent events; an architecture test checks it
- [ ] A fake implementation of the contract drives the live view in a test
