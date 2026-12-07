---
type: story
disposition: ready-for-human
built: 8091ae109f99653a9741fe05dff74d50e0e22e53
---
# Measure what the run facade and the UI host need from herdr and Orca

## Goal
The stories of features `exchangeable-runner` and `portable-views` build on measured answers, not
on docs: herdr's calls for a worker's life cycle and for a mod as UI host, and Orca's answers for
the commands the facade forwards.

## Context
- The herdr app 0.1.20 with herdr-core (`hc`) 0.1.23 is installed on this machine (2026-12-07).
  Measure `hc` and `herdr-app`, not herdr's TUI (feature spec).
- Feature specs `exchangeable-runner` (sections "herdr app" and "Open") and `portable-views`
  (section "herdr app"). Facts go into `docs/herdr-facts.md` (new, the adapter's facts file) and
  `docs/orca-facts.md`, each with version and date.
- `herdr-app shot` saves the window as PNG, so the prototype mod can be checked without a human.
- One story for runner and UI host, because both measure the same app in one session.
- Design: deliberately without design (docs and a prototype mod).

## Acceptance criteria
- [x] `docs/herdr-facts.md` records, measured: how a worktree with branch and base is created for a space (`hc`, `herdr-app do` or git) and its answer; `hc run` for claude and codex with model, effort, a first prompt and the space and tab labels, and how a skill call arrives
  - evidence: docs/herdr-facts.md "Worktrees and spaces" and "Starting an agent": worktree by plain git, space by herdr-app do space.new; hc run for claude and codex with model, effort, first prompt, herdr.space/herdr.tab labels; a skill as first prompt runs as slash command, by hc send it arrives inside <hc> tags.
- [x] The file records the address a started agent gets, which environment variable names the terminal to a process inside it, and whether claude's and codex's hooks see that variable
  - evidence: docs/herdr-facts.md "Address and environment": address t<n>; HC_TERMINAL_ID names the terminal; claude and codex hooks saw it.
- [x] The file records how one process waits until any of several agents leaves `working` (`hc` wait or an event stream), what it answers for `done`, `blocked` and an ended terminal, and how it recovers after lost events or a restart of herdr-core
  - evidence: docs/herdr-facts.md "Waiting for agents": hc wait --children any and hc events --children-of, answers for done, blocked and exit, recovery after a core restart by a fresh snapshot. The state error stays unmeasured.
- [x] The file records what hc types into a parent agent about its children (notes, `<hc>` tags) when a worker is started from the coordinator's terminal, and whether `hc run --no-notify` with `hc wait --children any` or `hc events --children-of` still tells the coordinator of every finished, blocked, failed and ended worker, so it hears only `oxo`
  - evidence: docs/herdr-facts.md "What hc types into a parent agent": only a blocked note was typed; --no-notify children still reach hc wait --children any for done, blocked and exit.
- [x] The file records where claude and codex write their session files under herdr, so usage and user messages of a task can be read
  - evidence: docs/herdr-facts.md "Session files": claude under ~/.claude/projects/<cwd>/<id>.jsonl, codex under ~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl, with the user-message and usage fields.
- [x] The file records the command a mod and a shell run to focus an agent's terminal and a space, and the fields a mod reads for agents and their states
  - evidence: docs/herdr-facts.md "Focus": herdr-app do agent.focus / pane.focus / space.select, run() from a mod, and the fields of agents().
- [x] The file records whether a mod's `fetch` reaches `oxo ui` on loopback with a token header, how the mod gets the token (`exec` of `oxo`, a file, `props`), and whether a mod can load further modules (relative imports or one bundled `main.js`), so oxolotl's texts and view models run in a mod
  - evidence: docs/herdr-facts.md "Mods as UI host": fetch on loopback with a token header got 200 (401 without), token via props or readTextFile, exec of oxo fails without node on PATH, relative module import works.
- [x] The file records how the map can be drawn: gpui-kit elements for nodes, edges, pan and zoom, or an SVG file the mod writes and shows with `image()`; a prototype mod shows one map node with an edge in a `herdr-app shot`
  - evidence: docs/herdr-facts.md "Mods as UI host": gpui-kit nodes plus a paint_path edge showed in a herdr-app shot; image() of an SVG showed nothing.
- [x] `docs/orca-facts.md` records whether an orchestration command waits for `worker_done` or `ask` of a run, or only `check` without waiting, and the CLI command a worker sends `worker_done` with
  - evidence: docs/orca-facts.md "Coordinator runs": check --peek --wait --types worker_done blocked until worker_done (1.4.292); "Workers of a run": the worker_done command from the preamble.
- [x] `docs/orca-facts.md` records whether codex and agy workers follow a protocol section at the top of the spec over Orca's worker preamble, as claude did
  - evidence: docs/orca-facts.md "Workers of a run": codex and antigravity followed a protocol section above the preamble (1.4.292).
- [x] The story's end names, per open point of the spec of `exchangeable-runner`, the answer or why it stays open; where an answer changes a detail of ADR-0013 or ADR-0014, the ADR gets a line saying so
  - evidence: Section "End" of this story answers each open point; ADR-0013 and ADR-0014 do not exist yet, story 020 writes them with these details.

## End (2026-12-07)
Answers to the open points of the spec of `exchangeable-runner`:
- How `oxo run wait` waits: on herdr, `hc wait --children any` run from the coordinator's terminal
  (`oxo` inherits `HC_TERMINAL_ID`, so the workers it starts there are that terminal's children);
  it returns per child on done, blocked and exit, also for `--no-notify` children, and fails with
  exit 5 `unavailable` when the core restarts, so the wait reruns. On Orca, `orchestration check
  --wait --types …` on the run's mailbox blocks until mail arrives. Whether Orca's wake-up by typed
  message stays is not a measurement: with a blocking `oxo run wait` the coordinator does not need
  it; the builder of the facade decides.
- Protocol section over the preamble: codex and antigravity followed it, as claude did. Orca then
  posts an escalation "Worker stopped without reporting" per worker, which the facade has to
  expect.
- Runner from the environment: `HC_TERMINAL_ID` (with `HC_TERMINAL_SOCKET`) names a herdr
  terminal, `ORCA_TERMINAL_HANDLE` an Orca one; both reach agent hooks. The proposal holds.

Findings for later stories:
- herdr-core and a mod's `exec` run with the login `PATH`, which here lacks node: `codex` and
  `oxo` did not start. The herdr runner has to start agents with a `PATH` that finds them, and a
  mod gets the token through `props` or a file rather than `exec` of `oxo`.
- codex shows no status at its folder-trust dialog, so a waiting coordinator does not learn of it.
- The map in a mod draws edges with `paint_path`; `image()` of an SVG showed nothing.
- ADR-0013 and ADR-0014 do not exist yet; story `exchangeable-runner/020` writes them with these
  details.
