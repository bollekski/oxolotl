---
type: story
blocked_by: [exchangeable-runner/030-agent-catalog]
review: required
built: ef272edf8435daec86dff8e52837bb57796ee78b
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
- [x] The map, the live view, the list of single sessions and the status bar show the same agents, states, tasks, badges, ended sessions and running run as before; their existing tests pass unchanged in their assertions
  - evidence: npm run verify passes at 8279dcb: test/plugin-worker/live.test.ts, status-bar.test.ts, start.test.ts and open-command.test.ts pass with only their setup wiring changed (git diff of test/ touches no assertion)
- [x] Only the Orca implementation of the contract calls `agents.list`, `terminal.list`, `terminal.read` or `terminal.focus` or subscribes to agent events; an architecture test checks it
  - evidence: test/architecture/session-observation.test.ts: src/ calls agents.list, terminal.list/read/focus and subscribes to agent.* events only in src/logic/runner.orca/ (editor frames under src/host/plugin-ui/ are views, left to portable-views per ADR-0014)
- [x] A fake implementation of the contract drives the live view in a test
  - evidence: test/plugin-worker/live-observation.test.ts: a fake SessionObservation feeds work.live (agents, state change, tool call placing the badge), terminal.peek and terminal.focus without any agents.list call to the host
