# Orca

Measured with the Orca CLI on Linux, 2026-12-10. `orca agent-context` prints the full command
schema.

- **Own terminal**: the environment variable `ORCA_TERMINAL_HANDLE` names it.
- **Other terminals**: `orca terminal list --json` lists each with `handle`, `worktreePath`,
  `title` and `preview`. An agent process carries its handle in its environment
  (`/proc/<pid>/environ`, `ORCA_TERMINAL_HANDLE`).
- **Wait for a turn end**:
  `orca terminal wait --terminal <handle> --for tui-idle --timeout-ms <ms> --json` returns
  `"satisfied": true` once the terminal is idle. On an idle terminal it returns at once, so
  check the transcript for a new turn end before you wait again.
- **Screen**: `orca terminal read --terminal <handle>`.
