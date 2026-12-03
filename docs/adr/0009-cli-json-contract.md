---
category: architecture
---

# The CLI's JSON is the only versioned contract

The plugin worker calls the Logic contracts in-process. Everything outside the repository
(agents, skills, hooks, scripts) uses the CLI with `--json`. Every JSON output carries
`schemaVersion`, an integer. Adding a field keeps it; removing or changing the meaning of a field
raises it. Snapshot tests guard the schema.

## Options considered

- **In-process for the plugin, CLI JSON for the rest** (chosen). Plugin and core ship together
  (ADR-0001), so there is nothing to version between them.
- **Plugin through the CLI as well.** One path, but a process per request and a binary to find
  in the worker.
- **Package version (semver) instead of `schemaVersion`.** Ties the contract to every release.

## Consequences

- Panel and worker talk through `plugin.request`; that protocol is internal and unversioned.
