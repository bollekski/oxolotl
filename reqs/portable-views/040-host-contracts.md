---
type: story
blocked_by: [portable-views/030-transport-and-tokens]
---
# Workspaces, UI state and settings sit behind host contracts

## Goal
The plugin worker reads workspaces, keeps its UI state and reads its settings through contracts
with an Orca implementation, so a second host can supply its own.

## Context
- Today the worker calls `workspace.list` and `workspace.readContext`, keeps runs index,
  sessions, map settings and editor state in `orca.storage` and reads Orca's plugin settings
  (`storage.ts`, `workspace.ts`, `project-settings.ts`, `agent-settings.ts`).
- Stored state keeps its keys: no migration for Orca users.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] In Orca, stored map settings, editor state, single sessions and plugin settings of an existing install show as before
- [ ] Only the Orca implementations call `workspace.list`, `workspace.readContext`, `orca.storage` or the plugin settings; an architecture test checks it
- [ ] A file implementation keeps UI state per project folder in the user's state folder and settings in the user's config file (spec "Decisions"), and a value across a restart; a test checks both with a temporary home folder
