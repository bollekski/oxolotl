---
type: feature
---
# oxolotl's views on a terminal-only host

## Goal
A user who runs oxolotl on a host without web panels (first adapter: herdr) sees and steers their
work there: the map, the runs and starting a run or a session, at least for what the CLI cannot
show well.

## Context
- The views today are web panels of the plugin host; a terminal-only host offers terminal panes,
  no plugin storage, no status bar and no tool hook (findings of 2026-12-07).
- Waits for the second runner: the feature that lets oxolotl run on herdr next to Orca. Add it to
  `blocked_by` once it exists.
- The way to show the views is open on purpose: a terminal pane, a local web UI for both hosts, or
  CLI and skills only. Decide when the runner works.
