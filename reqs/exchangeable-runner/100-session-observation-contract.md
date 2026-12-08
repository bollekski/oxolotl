---
type: story
blocked_by: [exchangeable-runner/030-agent-catalog]
review: required
built: ef272edf8435daec86dff8e52837bb57796ee78b
verified: fb8fa2b6a699b0573f41f45bb8a0dda31b23d508 review-codex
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
  - evidence: npm run verify passed all 1446 tests. Existing assertions in map-live, live, start, status-bar, and open-command still pass. The open map refreshes its waiting count through the worker event.
- [x] Only the Orca implementation of the contract calls `agents.list`, `terminal.list`, `terminal.read` or `terminal.focus` or subscribes to agent events; an architecture test checks it
  - evidence: test/architecture/session-observation.test.ts scans all of src/ and allows the listed host calls and agent subscriptions only in logic/runner.orca/session-observation.ts. It rejects a direct editor subscription and a terminal call in a sibling adapter file.
- [x] A fake implementation of the contract drives the live view in a test
  - evidence: test/plugin-worker/live-observation.test.ts supplies a fake SessionObservation to work.live, including the tool call that places an agent at the story, and verifies terminal preview and focus through the fake.
