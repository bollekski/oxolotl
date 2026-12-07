---
type: story
blocked_by: [exchangeable-runner/080-runner-herdr]
---
# Usage and user messages of herdr runs

## Goal
The run report and `oxo messages` show tokens, cost, duration and user messages of herdr tasks as
they do for Orca tasks.

## Context
- Readers of the session files come from the agent catalog (030); the task's session from the
  run store (060); session file places from story 010.

## Acceptance criteria
- [ ] For a finished herdr task of claude and of codex, `taskExecutions` reports agent, model, tokens and duration from the session files (fixture sessions)
- [ ] `oxo messages <id>` lists what the user typed into a herdr task's session, without the brief
- [ ] A task whose session file is missing reports `unavailable` with the path it looked for
