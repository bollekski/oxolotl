---
type: story
refs: [docs/evolution.md]
review: required
built: 20bfdcd186cdea53c006055f48fc8d77e271ec79
---
# The end report counts the user's messages per task

## Goal
Every run report shows which tasks of the factory needed a person: each task line carries the
number of messages the user typed into the task's session.

## Context
Decided with the user on 2026-12-07, while marking evolution/090 for the coach. A person writing
into a factory task is a correction: the factory did not get through alone. The count is the
durable signal in Git; the text stays with the agent, and the coach reads it live
(evolution/110-coach-reads-user-messages). The text of a user message never enters Git, in this
project or any other.

What exists: `runner.orca` finds the agent's local session of a dispatch and reads its usage in
the window of the task (`src/logic/runner.orca/session-usage.ts`, `usage-claude.ts`,
`usage-codex.ts`); `saveEndReport` in `src/logic/pipeline/end-report.ts` writes one line per
task when the run ends.

Orca writes into a worker's terminal too, so the agent records Orca's text as the user's: the
dispatch prompt (`Your task ID is: …`) and the notice `You have 1 orchestration message. Run
\`orca orchestration check --terminal …\``. The user observed this; the claude session of
task_84aa5f4a9060 (claude 2.1.337) records both with origin `human`, like the user's own five
messages. Orca's text is no user message.

Fits one session: one reader per agent in the runner adapter, the contract field and one line of
the end report.

## Acceptance criteria
- [x] The facts file of the first runner names the text Orca writes into a worker's terminal and how claude and codex record it, with the versions of Orca and the agents and the date
  - evidence: docs/orca-facts.md, section "Text in a worker's terminal": the dispatch prompt and the notice `You have <n> orchestration message. Run `orca orchestration check ...``, recorded by claude as user rows with origin human and by codex as response_item user messages; Orca 1.4.292, claude 2.1.326-2.1.337, codex 0.169.0-0.174.0, 2026-12-07
- [x] A task whose session holds messages the user typed during the task carries `User messages: <n>` in its end-report line, counting neither the dispatch prompt nor Orca's notices
  - evidence: src/logic/runner.orca/user-messages.ts counts typed messages after the dispatch prompt up to completion and skips Orca's notice; test/logic/runner-orca.test.ts: claude worker with prompt, notice, skill, tool result, task notification and two typed messages yields 2, codex worker with notice and skill yields 1; end-report line `User messages: 2` in test/logic/run-defer.test.ts
- [x] A task without such messages carries `User messages: 0`
  - evidence: the count is a number from user-messages.ts; a session without typed messages yields 0, which the end report prints as `User messages: 0` via String (end-report.ts taskLine)
- [x] A task whose session the runner cannot read carries `User messages: not available (<reason>)`, never 0
  - evidence: missingUsage sets userMessages to unavailable; test 'reports the user's messages as not available when it cannot read the session' in test/logic/runner-orca.test.ts; end-report.ts prints `not available (<reason>)`
- [x] No file the run writes into the repository holds the text of a user message
  - evidence: TaskExecution.userMessages is a number only; the claude test asserts the execution holds no message text; the end report writes only the count
- [x] `oxo check` and `npm run verify` pass
  - evidence: `oxo check`: No findings; `npm run verify`: 96 files, 1297 tests passed
