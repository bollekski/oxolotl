# Run report of portable-views/090-herdr-host

The earlier finding about the missing host binding is resolved. `oxo ui` now supplies the app's
workspaces, session observation, and navigation to the facade. Status remains unavailable as
specified. The review used the existing live-check evidence for the desktop pane.

## Findings

- `src/host/ui-composition/local-ui.ts:103` gives the project-scoped HTTP facade the app's global
  focused workspace. A project-relative request can consequently read or change the project in
  whichever space is focused, even when the server belongs to a different project. Story 080's
  project boundary also needs to hold for implicit project selection. Scope that selection to the
  server's project and cover two open projects in the HTTP tests.
- `src/host/herdr-app/workspaces.ts:17` resolves every listed space's Git metadata before finding
  the focused space. If the folder of an unrelated open space was moved or deleted, `git -C`
  fails and `project.focused` fails for the healthy space too. Project requests such as `work.live`
  also use the all-or-nothing list. Resolve the focused space independently and handle the known
  missing-folder case in the list while still reporting unexpected Git errors.
- `src/host/herdr-app/session-observation.ts:85` takes the state from `hc ls` and its timestamp
  from a later `hc get`. A transition between the two calls pairs the old state with the new
  timestamp. If a terminal finishes between calls, the documented finished record has no
  `status_ms`, so the adapter rejects the entire agent list. Read state and timestamp from the
  same record and handle terminals that end or disappear during the read.
- `src/host/herdr-app/session-observation.ts:167` reconnects to `hc events` after the core restarts,
  but the new snapshot only populates the terminal-to-space cache. Clients already subscribed to
  `agent-state.changed` hear nothing about changes during the gap and can keep displaying a stale
  state until another status event arrives. Reconcile the snapshot on reconnect and notify the
  facade of the changes, as described in `docs/herdr-facts.md` under “Waiting for agents”.
