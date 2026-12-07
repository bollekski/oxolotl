---
type: feature
refs: [ADR-0006, ADR-0012]
disposition: needs-triage
---
# oxolotl runs on Orca and herdr behind an exchangeable runner

## Goal
oxolotl runs its work on Orca and on herdr, and in principle on any further runner, without a
change to its logic, data, CLI or skills. Coordinator and workers of a run speak only to `oxo`;
a runner adapter forwards to the runner. herdr opens oxolotl to its users (source: conversation
with the user, 2026-12-07).

## Target picture
`docs/architecture/exchangeable-runner.svg` shows the target components and who calls whom; its
source is `docs/architecture/exchangeable-runner.architecture.json`. Update both when the cut
changes.

## Decisions (user, 2026-12-07)
- herdr comes next to Orca, it does not replace it. This supersedes the replacement plan in
  `.notes/herdr-integration-plan.md`, which rejected two runners side by side.
- Execution model C with a facade: the coordinator stays an agent. It and the workers call only
  `oxo run` commands for the task graph (ready tasks, start a worker, wait, finish, ask). A runner
  with its own orchestration (Orca) gets them forwarded to it; for a runner without one (herdr)
  oxolotl keeps the task graph itself, in a Logic component shared by every such runner, not in
  the adapter.
- Scope "everything exchangeable": the runner, the agent catalog (skill folders, models, skill
  syntax, reading usage and user messages from an agent's session files) and the observation of
  agent sessions (map, live view, status bar) sit behind contracts. The plugin host stays Orca's
  adapter but keeps no domain knowledge.
- Out of scope: oxolotl's views on a second UI host and the host contracts for workspaces, UI
  state, settings, navigation and status (feature `portable-views`), remote hosts
  (`remote-hosts`).

## Today
- `src/logic/runner.contract/` already keeps Logic free of Orca; `test/architecture/brands.ts`
  checks it. Orca is wired in two composition roots (`src/host/cli/main.ts`,
  `src/host/plugin-worker/main.ts`).
- Orca's orchestration holds every run's task graph, starts workers and wakes the coordinator on
  `worker_done` and `ask` (ADR-0006, ADR-0012, `docs/orca-facts.md` "Coordinator runs").
  The coordinator brief relies on Orca's commands besides `oxo run advance --from <handle>`.
- `src/logic/runner.orca/` also holds knowledge of the agents (claude, codex, agy).
- The plugin worker reads agents and terminals straight from Orca's host API (`live.ts`,
  `sessions.ts`, `status-bar.ts`, `map-handlers.ts`, `workspace.ts`).

## herdr (docs 0.9.5, read 2026-12-07, not yet measured)
Has workspaces, panes, `worktree.create`, `agent.start`, `agent.prompt` with wait,
`agent.read`, `agent.wait`, states `idle`/`working`/`blocked`/`done`/`unknown`,
`events.subscribe`, `HERDR_PANE_ID` in every pane, detection of 20+ agents. Has no run, task
graph, coordinator, plugin storage, status bar or tool hook.

## Constraints
- Technology neutrality (`AGENTS.md`): contracts, Logic, requirements and docs name capabilities;
  a brand only in its adapter and the adapter's facts file. `herdr` joins `vendorBrands` before
  its adapter.
- Both adapters pass the same contract tests, so a rule like "a task whose dep failed stays
  pending" holds on each runner.
- Orca users lose nothing: runs, measurements, map badges and wake-ups keep working; no migration
  of existing Orca runs.
- Axolotl principle: agents learn one command set (`oxo`) instead of `oxo` plus the runner's.

## Open (settled by story 010 or the builder)
- How `oxo run wait` waits on each runner; whether Orca's wake-up by typed message stays.
- Whether a protocol section in the spec beats Orca's worker preamble for codex and agy.
- Proposal: the CLI picks the runner from the environment it runs in (`HERDR_ENV`, Orca's
  terminal handle); a project setting may override.
