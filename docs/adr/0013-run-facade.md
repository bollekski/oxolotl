---
category: architecture
supersedes: ADR-0006
refs: [exchangeable-runner, exchangeable-runner/020-adrs]
---

# Agents speak only to `oxo`; oxolotl keeps a run's task graph when the runner has none

A run's coordinator stays an agent. It and the workers reach the run only through the run
facade, the `oxo run` commands for the task graph: list ready tasks, start a worker, wait,
finish a task, ask. Each runner sits behind `runner.contract`. A runner that keeps a task
graph of its own (runs, tasks with deps, a worker's report and question as messages) gets the
commands forwarded to it and keeps the graph, as before. A runner that only supervises agents
keeps none: it starts them, knows which agent started which, and reports when one ends a turn,
blocks on a question or exits. For such a runner oxolotl keeps the task graph itself, in one Logic
component shared by every such runner, with its tasks and sessions in a run store; the adapter
maps starting and waiting onto the runner's supervision. Decided by the user on 2026-12-07.

The runner supplies the coordinator's wait instruction through `runner.contract` (story
`exchangeable-runner/120-orca-coordinator-idles`). On Orca the coordinator ends its turn while
workers run. Orca types a notification into its terminal when worker news arrives. The coordinator
then uses `oxo run wait` to take the message from the mailbox. On herdr the coordinator blocks in
`oxo run wait`, which waits for news of its children through `hc wait --children any`. See
`docs/orca-facts.md` and `docs/herdr-facts.md` for the measurements. A protocol section above
Orca's worker preamble holds for claude, codex and antigravity.
The CLI can tell the runner from the environment (`HC_TERMINAL_ID`, `ORCA_TERMINAL_HANDLE`).

## Options considered

- **A: oxolotl coordinates, no coordinator agent.** A process of oxolotl starts ready tasks and
  advances the graph itself. Deterministic, but it must stay alive for the whole run, poll every
  runner, and answer a worker's question in its own UI; the judgment an agent brings to a stuck
  worker or an unclear finding is lost. ADR-0012 rejected the same shape for the plugin worker.
- **B: each adapter coordinates.** Every runner adapter brings its own task graph and coordinator
  protocol. A runner with a task graph of its own (Orca, the first adapter) needs nothing new, but
  every runner that only supervises agents (herdr, the second) rebuilds the graph, and rules such as "a task whose dep
  failed stays pending" drift apart between adapters. Agents learn the runner's commands next to
  `oxo`'s.
- **C: the coordinator stays an agent behind a facade** (chosen). Agents learn one command set,
  `oxo`, on every runner (axolotl principle of `north-star.md`). The task graph exists once for
  every runner that only supervises agents, so one set of contract tests holds the same rules on
  each runner. A runner with a task graph of its own keeps doing what it does natively, so its users lose no run,
  measurement, badge or wake-up and nothing is migrated.

## Consequences

- ADR-0006 no longer holds as written: a run goes through the runner's task graph only where the
  runner keeps one; otherwise oxolotl's shared task graph carries it. The coordinator stays an
  agent on every runner.
- ADR-0012's decision stays: oxolotl decides only after a verify, through `oxo run advance`. Its
  mechanism changes: the coordinator no longer calls the runner's own commands, and on a runner
  that only supervises agents the shared task graph, not the runner, answers which tasks are
  ready and records their outcome, and `oxo run wait` turns the runner's news of a worker into
  that outcome for the coordinator.
- "Nothing is mirrored" (`docs/domain-model.md`) still holds: the shared task graph is the only
  truth of a run on a runner that only supervises agents, not a copy.
- The agent catalog (skill folders, models, skill syntax, reading an agent's session files) and
  the observation of agent sessions sit behind contracts of their own; the runner adapter keeps
  no knowledge of the agents it starts (`docs/components.md`, "Target: exchangeable runner and
  portable views").
