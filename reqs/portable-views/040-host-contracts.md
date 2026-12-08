---
type: story
review: required
built: c3c7bd694cce7b56c730ee0abdcf0d9c28635228
verified: 580e45961e9deef727f091eed37a5490839845ae review-codex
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
- [x] In Orca, stored map settings, editor state, single sessions and plugin settings of an existing install show as before
  - evidence: test/plugin-worker/stored-state.test.ts reads legacy map.settings and sessions keys and plugin settings through activate; map-settings.test.ts checks the existing error response for invalid stored settings.
- [x] Only the Orca implementations call `workspace.list`, `workspace.readContext`, `orca.storage` or the plugin settings; an architecture test checks it
  - evidence: test/architecture/host-contracts.test.ts scans src for Orca workspace, storage and settings access outside the corresponding adapters and rejects method aliases, bracket access and destructuring in regression cases.
- [x] A file implementation keeps UI state per project folder in the user's state folder and settings in the user's config file (spec "Decisions"), and a value across a restart; a test checks both with a temporary home folder
  - evidence: test/host-contracts/user-folders.test.ts verifies project isolation, both files under a temporary home, persistence across new adapter instances, XDG overrides and concurrent writes by separate instances.
