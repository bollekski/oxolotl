---
type: story
blocked_by: [exchangeable-runner/030-agent-catalog]
review: required
---
# Map, live view, single sessions and status bar read agent sessions through a contract

## Goal
Which agents and terminals run where, in which state and on which task, reaches the map, the live
view, the list of single sessions and the status bar through a session observation contract, so a
second runner can feed them.

## Context
- Today `src/host/plugin-worker/live.ts`, `map-handlers.ts`, `sessions.ts` and `status-bar.ts`
  call Orca's host API for agents and terminals (`agents.list`, `terminal.list`,
  `terminal.read`, `terminal.focus`, `agent.status.changed`, `agent.tool.after`).
- Workspaces (`workspace.list`, `workspace.readContext`) are not part of this contract: story
  `portable-views/040` puts them behind a contract of their own.
- The Orca implementation keeps using the host API inside the worker; only its place changes.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] The map, the live view, the list of single sessions and the status bar show the same agents, states, tasks, badges, ended sessions and running run as before; their existing tests pass unchanged in their assertions
- [ ] Only the Orca implementation of the contract calls `agents.list`, `terminal.list`, `terminal.read` or `terminal.focus` or subscribes to agent events; an architecture test checks it
- [ ] A fake implementation of the contract drives the live view in a test
