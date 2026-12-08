---
type: story
review: required
built: c3c7bd694cce7b56c730ee0abdcf0d9c28635228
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
  - evidence: test/plugin-worker/stored-state.test.ts: map settings and editor state under map.settings:<project>, single sessions under sessions:<project> and plugin settings of an existing install answer as before; existing worker tests (map-settings, editor-state, start, runs, requirements) pass with unchanged assertions
- [x] Only the Orca implementations call `workspace.list`, `workspace.readContext`, `orca.storage` or the plugin settings; an architecture test checks it
  - evidence: test/architecture/host-contracts.test.ts: workspace.list, workspace.readContext, storage and plugin settings appear only in src/host/workspaces.orca, ui-state.orca and user-settings.orca
- [x] A file implementation keeps UI state per project folder in the user's state folder and settings in the user's config file (spec "Decisions"), and a value across a restart; a test checks both with a temporary home folder
  - evidence: test/host-contracts/user-folders.test.ts: ui-state.json keeps a value per project folder under <tmp home>/.local/state/oxolotl/ across a new instance, user-settings.json reads <tmp home>/.config/oxolotl/settings.json after a new instance
