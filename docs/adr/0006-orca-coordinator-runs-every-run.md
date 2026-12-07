---
category: architecture
---

# Orca's coordinator runs every run

Superseded by ADR-0013: a run goes through Orca's coordinator only on a runner that keeps a
task graph of its own; on a runner that only supervises agents, oxolotl keeps the task graph itself, and the
coordinator and workers speak only to `oxo`.

Every run of work goes through Orca's coordinator. oxolotl has no runner of its own: it
starts runs, names roles and reads their state by run id; the execution itself lives in Orca
(see "Nothing is mirrored" in `docs/domain-model.md`).

## Options considered

- **Orca's coordinator** (chosen). Orca already abstracts agents (`orca agent launch --agent`)
  and runs tasks with dependencies.
- **An own runner** (for example in containers): full control, but a second system to build and
  operate.
- **takt**: rejected in ADR-0005.

## Consequences

- Pipelines name roles; one adapter maps roles to Orca agents. A capability layer of its own
  comes only when Orca is not enough.
- A run on a coupled `orca serve` keeps working while the local Orca app is closed, and the
  user follows it again after reopening (`docs/orca-facts.md`, "Coupled server", measured on a
  server in the LAN). Orca therefore stays the runner for agents on servers; long runs need a
  coupled server, not the open local app. A server outside the LAN or a private network
  needs `--allow-public` and was not measured.
