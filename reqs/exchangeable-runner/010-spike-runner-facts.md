---
type: story
---
# Measure what the facade needs from herdr and Orca

## Goal
The stories of this feature build on measured answers, not on docs: herdr's calls for a worker's
life cycle and Orca's answers for the commands the facade forwards.

## Context
- herdr is not installed on this machine; the user installs the herdr app (v0.1.20 or newer)
  with herdr-core first. Measure `hc` and `herdr-app`, not herdr's TUI (feature spec).
- Feature spec, sections "herdr" and "Open". Facts go into `docs/herdr-facts.md` (new, the
  adapter's facts file) and `docs/orca-facts.md`, each with version and date.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] `docs/herdr-facts.md` records, measured: how a worktree with branch and base is created for a space (`hc`, `herdr-app do` or git) and its answer; `hc run` for claude and codex with model, effort, a first prompt and the space and tab labels, and how a skill call arrives; the address a started agent gets and the variables in its terminal
- [ ] `docs/herdr-facts.md` records how one process waits until any of several agents leaves `working` (`hc` wait or an event stream), what it answers for `done`, `blocked` and an ended terminal, and how it recovers after lost events or a restart of herdr-core
- [ ] `docs/herdr-facts.md` records where claude and codex write their session files under herdr, so usage and user messages of a task can be read
- [ ] `docs/orca-facts.md` records whether an orchestration command waits for `worker_done` or `ask` of a run, or only `check` without waiting, and the CLI command a worker sends `worker_done` with
- [ ] `docs/orca-facts.md` records whether codex and agy workers follow a protocol section at the top of the spec over Orca's worker preamble, as claude did
- [ ] The story's end names, per open point of the feature spec, the answer or why it stays open
