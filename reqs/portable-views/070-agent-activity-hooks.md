---
type: story
blocked_by: [portable-views/050-ui-facade, exchangeable-runner/030-agent-catalog]
review: required
built: 58edc9aa7f54ee0bab0d330cd62e0202f4c4441d
verified: 18ac7026049cb410ea50050c476bef000fbe1ac7 review-codex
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
- [x] `oxo init` sets up the activity hook for claude and codex next to the read hook; a hook whose agent lacks hooks is listed as missing, not faked
  - evidence: test/cli/init.test.ts covers Claude read/activity, Codex activity, missing hooks and updating an existing registration. A temporary project also ran the generated commands with Orca’s Electron runtime and no npm hook binaries.
- [x] In Orca, the map's focus badges appear for claude and codex as before, with `agent.tool.after` no longer subscribed
  - evidence: test/plugin-worker/live.test.ts reports native Claude and Codex hook payloads through the built hook, receives focus.changed and reads the item focus from work.live against a fake Orca host. test/architecture/session-observation.test.ts checks the old subscription is absent. The generated commands also ran on the installed Orca Electron runtime. The live editor and agent hook trust prompts were not exercised.
- [x] A failing hook leaves the agent's turn untouched; a test checks the hook exits 0 and reports the failure on stderr
  - evidence: test/agent-hooks/activity-hook.test.ts invokes the built hook with invalid JSON, missing tool input, no terminal and an unwritable state folder. Every case asserts exit 0, empty stdout and a diagnostic on stderr.
