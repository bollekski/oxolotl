---
type: story
---
# Measure what herdr offers a UI host

## Goal
The builders of the herdr host adapter know from measurement how herdr focuses a pane, reports
agent states, reads a pane and tells a hook which pane it runs in.

## Context
- Feature spec "herdr": plan of 2026-11-27 on docs 0.9.5, nothing measured.
- Facts go to `docs/herdr-facts.md`, the adapter's facts file; story `exchangeable-runner/010`
  writes runner facts there too, this story adds the UI host's.
- Design: deliberately without design (docs only).

## Acceptance criteria
- [ ] `docs/herdr-facts.md` records, with version and date, the command that focuses a pane and a workspace, the events and fields of agent state changes, how `agent.read` returns a pane's text, and which environment variable names the pane to a process inside it
- [ ] The file records whether claude's and codex's hooks see that variable when they run inside a herdr pane
