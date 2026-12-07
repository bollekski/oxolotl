---
type: story
blocked_by: [exchangeable-runner/100-session-observation-contract]
---
# Single sessions and status bar read sessions through the contract

## Goal
The list of single sessions and the status bar learn whether a session still runs through the
session observation contract of story 100.

## Context
- Today `src/host/plugin-worker/sessions.ts` and `status-bar.ts` call `workspace.list` and
  `terminal.list` of Orca's host API.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] Ended sessions and the running run in the status bar show as before; existing tests pass unchanged in their assertions
- [ ] `sessions.ts` and `status-bar.ts` call no host method of Orca for terminals or workspaces
