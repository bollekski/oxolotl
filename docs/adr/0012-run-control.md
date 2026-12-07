---
category: architecture
---

# Orca carries the run, oxolotl decides only after a verify

Superseded in part by ADR-0013: the mechanism, the coordinator calling Orca's commands and Orca
starting tasks and waking it, holds only on a runner that keeps a task graph of its own; the
coordinator reaches every runner through `oxo run` commands. The decision after verify stays.

A run of a story is an Orca Run whose plan is a task graph: the pipeline's steps become tasks
with `deps`. Orca's coordinator agent starts ready tasks itself and is woken by Orca on
`worker_done` and on `ask`, as measured in `docs/orca-facts.md`. oxolotl adds nothing to
that loop except one decision: when a verify task completes and the story's derived delivery is
`unmet`, `oxo run advance <story> --pipeline <name> --from <handle> --json` adds a fix task and a new verify
task, until the pipeline's round limit. The coordinator's brief tells it to call that command
after every verify.

## Options considered

- **Orca's task graph and coordinator, oxolotl decides after verify** (chosen): uses what Orca
  does natively; the one decision is deterministic and testable.
- **Coordinator agent follows the pipeline as text:** less code, but the flow depends on the
  model.
- **Plugin worker as coordinator** through a plain terminal identity: no agent, but it must poll
  the run's inbox, stay warm and answer questions in its own UI.
