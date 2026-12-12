---
type: feature
refs: [ADR-0006, ADR-0012]
disposition: ready-for-agent
first_delivered: true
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
  with a task graph of its own (Orca) gets them forwarded to it; for a runner that only supervises
  agents (herdr: starts them, knows parent and children, waits for their news) oxolotl keeps the task graph itself, in a Logic component shared by every such runner, not in
  the adapter.
- Scope "everything exchangeable": the runner, the agent catalog (skill folders, models, skill
  syntax, reading usage and user messages from an agent's session files) and the observation of
  agent sessions (map, live view, status bar) sit behind contracts. The plugin host stays Orca's
  adapter but keeps no domain knowledge.
- herdr means the herdr desktop app: the adapter binds herdr-core (`hc`), which runs the app's
  terminals and agents. herdr's terminal program (TUI) is out of scope; it does not share agents
  with the app (user, 2026-12-07, after reading the app's docs).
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

## herdr app (docs of v0.1.20 in `defaults/AGENTS.md` of `herdrdev/herdr-app`, read 2026-12-07, not yet measured)
herdr-core (`hc`) starts a terminal (`hc run --keep --label herdr.space=<id> --label
herdr.tab=<id> -- claude`; the labels put it into a space and tab of the app), reads its screen,
sends it text and waits for an agent (`hc --help`). Agents report `working`, `blocked`,
`idle`, `done` (OSC 7501). A terminal started by an agent records it as `parent`. Terminals
keep running when the window closes; `hc machine ls` lists further machines. The app has spaces,
tabs, panes and a "New worktree" action. Has no run, task graph, coordinator or tool hook.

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
- Coordinator waiting is settled by story 120. On Orca the coordinator ends its turn and reads
  the worker news with `oxo run wait` when Orca wakes it with a typed notification. On herdr
  the coordinator blocks in `oxo run wait` until worker news arrives or the wait times out.
- Whether a protocol section in the spec beats Orca's worker preamble for codex and agy.
- Proposal: the CLI picks the runner from the environment it runs in (the herdr app's terminal
  variable from story 010, Orca's terminal handle); a project setting may override.

## State

Story 130 documents local Git write access for Codex CLI 0.177.3 in reqs/exchangeable-runner/130-codex-config-commit.md. Each linked checkout needs its exact Git directory alongside the common directory. No runner code changed.
