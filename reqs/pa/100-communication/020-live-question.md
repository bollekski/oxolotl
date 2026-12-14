---
type: story
blocked_by: [pa/100-communication/010-reachable-status]
---
# One live question pushed to the PA, the answer back, the work continues

## Goal
The user receives a live worker question through their PA without asking for an update, answers
it in conversation, and the waiting work continues with that answer.

## Context
The feature `pa/100-communication` holds the spec, the security rules, the shaping decisions
and the PA trial of 2026-12-13. Read them before building. The PA used for acceptance is the
user's PA (first adapter: OpenAI Dots through MCP; the user's PA is called Freddy) and the
garden map example project.

- Under ADR-0013 the coordinator owns the worker exchange. `src/logic/pipeline/coordinator-brief.ts`
  asks in the terminal; `src/logic/runner.contract/index.ts` makes waiting consume news and ties
  replies to the coordinator session. The PA needs the explicitly forwarded question and a return
  path through the coordinator, without a second consumer taking news from the coordinator.
- The first runner's ask returns immediately (`docs/orca-facts.md`); the open todo
  `pruefen-ob-orca-worker-fragen-jetzt-bis-zur-antwort-des` concerns a worker continuing
  without an answer. Verify that the layout step actually waits while other work proceeds.
- The question format comes from `release-2/120-run-questions`.
- The waiting worker keeps its session (shaping decision). Resuming reads its context uncached.
- Normal path only. Duplicate, late or conflicting answers, restarts, and run end come in
  `030-exactly-once`.

## Why it fits a session
Coordinator forwarding, one event type with its subscription and signature, one reply tool and the
return path: about 8–12 files with tests. The edge cases are cut out to keep it within budget.

## Acceptance criteria
- [ ] In the garden map run, the layout worker asks for the paper size; the coordinator forwards it to the user, while a question the coordinator can answer itself is not forwarded
- [ ] Without the user asking, the PA receives an event for the open question and tells the user; between subscription and event no model is called, and no build session is kept alive or resumed to check for events
- [ ] The event carries who asks, the work item and step, the context, the question, the recommendation with its reason, each option's effect and any costs, and marks the question text as untrusted content, separate from the structured fields; the PA's message to the user keeps the recommendation and its reason
- [ ] The event is the run event `question.asked` of `release-2/065-run-hooks`, with its name and JSON, emitted by oxolotl, not the runner; it leaves oxolotl within seconds after the coordinator forwards the question, and when connecting the user sees how often the adapter's provider picks up events
- [ ] Events are signed and go only to the target registered with the subscription; a forged signature fails verification (test)
- [ ] The user chooses A4 in conversation; the project shows A4 and that it came through the PA with its name, and the layout continues with A4; an answer in the user's own words reaches the coordinator as text
- [ ] While the layout waits for the answer, other work of the run proceeds
- [ ] A reply for a question of another project, for a question that is not open, or without valid credentials is refused and changes nothing (tests); a reply is never executed as a command
- [ ] The story records the measured cost of resuming the waiting worker after its cache expired
- [ ] `npm run verify` passes
