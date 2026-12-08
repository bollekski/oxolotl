---
type: story
blocked_by: [portable-views/050-ui-facade, exchangeable-runner/030-agent-catalog]
review: required
built: 58edc9aa7f54ee0bab0d330cd62e0202f4c4441d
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
  - evidence: test/cli/init.test.ts 'sets up the read and activity hooks of claude and the activity hook of codex, and lists the hooks that do not exist' (.claude/settings.json, .codex/hooks.json; codex read and antigravity read/activity listed as missingHooks), plus text output, idempotence and broken-settings cases; src/host/cli/agent-hooks.ts, hooksOf in agent-catalog.builtin
- [x] In Orca, the map's focus badges appear for claude and codex as before, with `agent.tool.after` no longer subscribed
  - evidence: test/plugin-worker/live.test.ts 'places claude/codex at the item its activity hook reports a tool call to name' runs the built oxo-activity-hook in Orca's terminal term_1 and the map shows focus 010-ready; test/architecture/session-observation.test.ts checks orca-plugin.json has no contributes.hooks; onToolCall removed from session-observation.contract and runner.orca. Checked with the fake Orca host, not live in Orca
- [x] A failing hook leaves the agent's turn untouched; a test checks the hook exits 0 and reports the failure on stderr
  - evidence: test/agent-hooks/activity-hook.test.ts 'leaves the agent's turn alone on ...': unreadable input, missing tool_input, no runner terminal and unwritable state folder each exit 0 with empty stdout and the reason on stderr
