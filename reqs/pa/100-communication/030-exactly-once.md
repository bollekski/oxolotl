---
type: story
blocked_by: [pa/100-communication/020-live-question]
---
# The answer holds exactly once under disturbances

## Goal
Whatever happens between question and answer, the first authorized answer decides, the work
continues exactly once, and the user can tell an undelivered answer from an unanswered question.

## Context
The feature `pa/100-communication` holds the spec, the security rules, the shaping decisions
and the PA trial of 2026-12-13. Read them before building. The PA used for acceptance is the
user's PA (first adapter: OpenAI Dots through MCP; the user's PA is called Freddy) and the
garden map example project.

- Builds on `020-live-question` (normal path through the PA).
- The shared task graph rejects a second answer after success (`test/logic/task-graph.test.ts`).
  In `src/logic/task-graph/index.ts` the prompt precedes clearing the question; a crash between
  them could repeat delivery. Establish how the runner recognizes an already delivered answer
  after restart.
- The user can answer the same question in the project without a PA (requirement 5).

## Why it fits a session
No new interface; it hardens the answer path of story 2 and adds the closing events.

## Acceptance criteria
- [ ] The user answers A4 in the project, then the PA relays A3: the project keeps A4, the layout continued once, and the PA reports the existing A4 decision
- [ ] The reverse order, PA first and project second, yields the same: the first answer stands, the work continued once
- [ ] When the confirmation of a reply is lost, the PA checks the question before retrying; it resends only if the question is still open, otherwise it reports the recorded decision or the reason for closure
- [ ] The PA distinguishes a failed or unconfirmed delivery from a question still waiting for the user and tells the user what to do next
- [ ] A restart of the run between delivering the answer and clearing the question does not continue the work a second time, and an open question survives the restart (test)
- [ ] When the run ends, fails terminally or is cancelled, open questions close with the reason and the PA receives events for the closing, the failure and the completion; a later reply cannot restart the run
- [ ] The PA receives an event when a question is answered or closed; the events are the run events `question.answered`, `question.closed` and `run.ended` of `release-2/065-run-hooks`, with their names and JSON
- [ ] `npm run verify` passes
