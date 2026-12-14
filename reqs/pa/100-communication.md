---
type: feature
---
# 1. Answer one live run question through a personal assistant

## Goal
Away from the terminal, the user can check one project, receive a live question through their personal assistant (PA) without asking for an update and answer it so the waiting work continues once.

## Spec

### First demonstration

One project, one run, one question and one adapter suffice. The garden map worker needs
a paper size before laying out the map. The coordinator asks the user through oxolotl.
The PA explains that A4 fits the home printer but needs abbreviated plant names and a
legend, while A3 has room for full names. It recommends A4 for home printing. The user
chooses A4 in the conversation. The project shows A4 and the layout continues once.
An A3 reply from the project arriving afterwards shows the existing A4 decision.

### Requirements

1. The user connects oxolotl to their PA once. A plugin is one way to do this. Providers without plugins can offer an equivalent connection. Changing providers leaves the pipeline and runner unchanged.
2. With the user's one-time consent, the PA can see project names and short descriptions to help identify the right project. The user selects and authorizes a project in conversation. If selection is unavailable, the user can give the PA a connection link from that project.
3. The user sees what data will cross the boundary and grants project status, event delivery and relay of their own answers. Additional rights require explicit consent. Connecting grants no decision rights or access to the computer, files, source code or internal logs.
4. On request the PA can explain what is done, in progress, blocked and why, what needs the user and what failed and why. Give enough context and actionable steps to resolve problems in conversation.
5. The coordinator explicitly forwards a live worker question that needs the user. Internal questions stay with the coordinator. Only the affected work waits. The user can also answer the same question in the project without a PA.
6. The PA receives events when a decision is needed, a question is answered or closed, or the run fails or completes. It can use the user's schedule to time interruptions. Other progress is available on request.
7. Proactive delivery is required for every adapter. Waiting for events costs no model tokens and neither keeps a build session alive nor resumes it to check for events. A PA that can only respond to status requests does not qualify.
8. Both paths show the same decision. Oxolotl accepts the first authorized answer to the original open question and resumes the affected work exactly once. Duplicate, late or conflicting answers cannot change it.
9. After reconnecting, the PA receives current run status and still-open questions. It skips obsolete prompts, including questions answered in the project while offline.
10. Revoking project access stops project updates, reads and replies through that PA, including pending retries. Work continues. Any delegated decisions pause and return to the user. The project remains available for answers.
11. The PA reaches oxolotl on the user's machine over public HTTPS (decision in `pa`) and authenticates itself before any read or reply. While the machine is off, nothing reaches the PA; on reconnection requirement 9 applies.

### Question and reply

The PA may rephrase the question, including in plain text. Preserve who is asking, the
work item and step, the context, the question, the recommendation and its reason, each
option's effect and any costs. Accept an alternative in the user's own words. The PA
relays the user's choice or free text without substituting its own decision.

| Situation | What the user observes |
| --- | --- |
| Confirmation is missing | The PA checks the original question before retrying. It resends the same answer only if still open and authorized. Otherwise it reports the recorded decision or reason for closure when authorized. |
| Delivery fails or cannot be confirmed | The PA distinguishes failed or unconfirmed delivery from a question the user has yet to answer. It explains what the user can do next. |
| The run is temporarily interrupted | The open question survives restart. A previously accepted answer cannot cause a second continuation. |
| The run ends, fails terminally or is cancelled | Open questions close with the reason. A late reply cannot restart the run. |

### Scope and sources

These decisions come from the user interview on 2026-12-14 and the question format in
`release-2/120-run-questions`. The user delegated the choice of project details visible
before project authorization. Names and short descriptions support later routing by intent.

The parent `pa` covers the journey from an idea to a usable app. Commissioning projects,
acting under a mandate and delivering the app belong to stages 2–4. General hooks, a new
inbox and classification of findings after a task are outside this exchange. The human-only
story `release-2/120-run-questions/010-worker-decisions` does not block it.

### Evidence needed before slicing

Use the same project and PA conversation to observe delivery, the recorded answer and
the worker's next action. Check the reverse order of replies, a lost confirmation,
interruption during delivery, offline resolution, cancellation and revocation. Check what
the PA can see before and after each grant. A written decision alone cannot demonstrate
that the worker waited or continued once.

## State

### Feasibility review (2026-12-14, code and documentation only)

- The first adapter targets OpenAI Dots through MCP. [MCP Events](https://developers.openai.com/plugins/build/mcp-events)
  supports Dots subscriptions and signed webhooks subject to workspace controls. The
  adapter needs persistent subscriptions, an accessible MCP service and outbound HTTPS.
  [Plugin setup](https://learn.chatgpt.com/docs/dots/computers-and-apps) is separate from
  computer access. Confirm that Freddy can subscribe and send an authenticated answer
  with project access alone. Verify idle token use and recovery after disconnection.
- Under ADR-0013 the coordinator owns the worker exchange. In
  `src/logic/pipeline/coordinator-brief.ts` it asks in the terminal.
  `src/logic/runner.contract/index.ts` makes waiting consume news and ties replies to the
  coordinator session. A second consumer could take news from the coordinator. The PA
  needs the explicitly forwarded question and a return path through the coordinator.
- The first runner's ask returns immediately (`docs/orca-facts.md`). The open check
  `todos/pruefen-ob-orca-worker-fragen-jetzt-bis-zur-antwort-des` concerns a worker
  continuing without an answer. Verify that layout actually waits while other work can proceed.
- The shared task graph rejects a second answer after success (`test/logic/task-graph.test.ts`).
  In `src/logic/task-graph/index.ts` the prompt precedes clearing the question. A crash
  between them could repeat delivery. Establish how the runner can recognize an already
  delivered answer after restart before relying on retries.

## Open points (review, 2026-12-14)

- A worker question carries text a worker derived from untrusted input. It reaches a PA that
  sees the user's mail and calendar. Mark questions as untrusted content for the PA.
- Oxolotl cannot tell whether the user answered or the PA chose. Record who gave each answer
  (the user, or the PA under a mandate) where the user can inspect it.
- An answer from a walk can take hours. A waiting worker session loses its prompt cache and
  resumes uncached. Decide between keeping the session and ending the task to restart it with
  the answer.
- Requirement 4 asks for actionable steps in conversation, but this stage grants no right
  beyond answering. Name the actions a user can take through the PA when a run fails.
- The first story is a walking skeleton: one event reaches the PA through the public endpoint
  and one answer comes back. The trial below used the PA's computer access, not MCP.

## PA trial (2026-12-13)

The user tested their PA, Freddy, with an isolated garden map project on Linux. The trial is
complete. These observations stand on their own if the temporary checkout disappears.

- Access to the machine through the coding agent alone left the PA seeing only its cloud
  computer. The PA later reached the local project. The exact setup change was not recorded.
  [Computer access](https://learn.chatgpt.com/docs/dots/computers-and-apps) is a separate grant.
- The PA correctly separated actionable work (`legend`), a human decision (`paper`) and work
  blocked by that decision (`layout`). In particular, `oxo next --json` includes
  `ready-for-human` items. The PA offered A4 and A3 and waited for the user's choice.
- After the user chose A4, we verified that local `decision.md` named the choice, the item and
  its consequence for the layout. All three requirements stayed unchanged. This demonstrated
  a return message. No live run consumed an answer or resumed.
- In a separate test the PA reported reusing its local coding task to check for `question.md`
  once a second and stopping on discovery. The user received the question without prompting
  again, with two selectable answers. The PA preserved both options but dropped the recommendation
  to abbreviate names and its reason (consistent readability). This fidelity issue matters even
  when the options are correct. Task identity and token use were not independently measured.

The earlier trial budget (30 minutes, up to five delegated tasks, no extra API charges)
covered that isolated example only.
