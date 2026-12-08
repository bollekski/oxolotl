---
type: story
blocked_by: [portable-views/050-ui-facade, exchangeable-runner/030-agent-catalog]
review: required
---
# The map's focus badges come from oxolotl's own agent hooks

## Goal
Which item an agent works on reaches the map on every runner: oxolotl's own hook of each agent
reports its tool calls, and Orca's tool hook is no longer needed.

## Context
- Today `map-handlers.ts` follows Orca's `agent.tool.after`, which Orca feeds from the agents'
  own hook integrations (`docs/orca-facts.md`); `agent-focus` derives the item from file paths
  and commands.
- `oxo-read-hook-claude-code` shows the shape of an own hook. The agent catalog of
  `exchangeable-runner/030` knows each agent's hook format.
- The hook names its session from the environment: Orca's terminal handle or the herdr app's
  terminal variable (`exchangeable-runner/010`).
- Design: deliberately without design (the badges stay as they are).

## Acceptance criteria
- [ ] `oxo init` sets up the activity hook for claude and codex next to the read hook; a hook whose agent lacks hooks is listed as missing, not faked
- [ ] In Orca, the map's focus badges appear for claude and codex as before, with `agent.tool.after` no longer subscribed
- [ ] A failing hook leaves the agent's turn untouched; a test checks the hook exits 0 and reports the failure on stderr
