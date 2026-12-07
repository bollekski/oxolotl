---
type: story
disposition: ready-for-human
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
- [ ] `docs/herdr-facts.md` records, measured: how a worktree with branch and base is created for a space (`hc`, `herdr-app do` or git) and its answer; `hc run` for claude and codex with model, effort, a first prompt and the space and tab labels, and how a skill call arrives
- [ ] The file records the address a started agent gets, which environment variable names the terminal to a process inside it, and whether claude's and codex's hooks see that variable
- [ ] The file records how one process waits until any of several agents leaves `working` (`hc` wait or an event stream), what it answers for `done`, `blocked` and an ended terminal, and how it recovers after lost events or a restart of herdr-core
- [ ] The file records what hc types into a parent agent about its children (notes, `<hc>` tags) when a worker is started from the coordinator's terminal, and whether `hc run --no-notify` with `hc wait --children any` or `hc events --children-of` still tells the coordinator of every finished, blocked, failed and ended worker, so it hears only `oxo`
- [ ] The file records where claude and codex write their session files under herdr, so usage and user messages of a task can be read
- [ ] The file records the command a mod and a shell run to focus an agent's terminal and a space, and the fields a mod reads for agents and their states
- [ ] The file records whether a mod's `fetch` reaches `oxo ui` on loopback with a token header, how the mod gets the token (`exec` of `oxo`, a file, `props`), and whether a mod can load further modules (relative imports or one bundled `main.js`), so oxolotl's texts and view models run in a mod
- [ ] The file records how the map can be drawn: gpui-kit elements for nodes, edges, pan and zoom, or an SVG file the mod writes and shows with `image()`; a prototype mod shows one map node with an edge in a `herdr-app shot`
- [ ] `docs/orca-facts.md` records whether an orchestration command waits for `worker_done` or `ask` of a run, or only `check` without waiting, and the CLI command a worker sends `worker_done` with
- [ ] `docs/orca-facts.md` records whether codex and agy workers follow a protocol section at the top of the spec over Orca's worker preamble, as claude did
- [ ] The story's end names, per open point of the spec of `exchangeable-runner`, the answer or why it stays open; where an answer changes a detail of ADR-0013 or ADR-0014, the ADR gets a line saying so
