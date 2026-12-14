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

1. The user connects oxolotl to their PA once. A plugin is one way to do this. Providers without plugins can offer an equivalent connection. Changing providers leaves the pipeline and runner unchanged. One PA is connected to a project at a time; another PA connects only after the first one's access is revoked (decision in `pa`).
2. With the user's one-time consent, the PA can see project names and short descriptions to help identify the right project. The user selects and authorizes a project in conversation. If selection is unavailable, the user can give the PA a connection link from that project.
3. The user sees what data will cross the boundary and grants project status, event delivery and relay of their own answers. Additional rights require explicit consent. Connecting grants no decision rights or access to the computer, files, source code or internal logs.
4. On request the PA can explain what is done, in progress, blocked and why, what needs the user and what failed and why. Give enough context and actionable steps to resolve problems in conversation.
5. The coordinator explicitly forwards a live worker question that needs the user. Internal questions stay with the coordinator. Only the affected work waits. The user can also answer the same question in the project without a PA.
6. The PA receives events when a decision is needed, a question is answered or closed, or the run fails or completes. These events are the run events of `release-2/065-run-hooks`, with their names and JSON; this feature builds the ones it needs (decision in `pa`). It can use the user's schedule to time interruptions. Other progress is available on request.
7. Proactive delivery is required for every adapter. Waiting for events costs no model tokens and neither keeps a build session alive nor resumes it to check for events. A PA that can only respond to status requests does not qualify. Oxolotl delivers or offers an event within seconds; how often the provider picks it up is a property of the adapter, shown to the user when connecting, with no upper bound (decision in `pa`).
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

### Evidence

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

## Decisions (user, 2026-12-14, shaping)

- Cut into four stories (below). The first shows reachability and authentication with read-only
  status; the second carries one live question to the PA and the answer back on the normal path;
  the third makes the answer hold exactly once under disturbances; the fourth covers reconnection
  and revocation.
- A waiting worker keeps its session while the answer takes hours. Resuming reads its context
  once uncached; story 2 measures that cost. Ending the task and restarting it with the answer
  stays an option if the measurement argues for it.
- When a run fails, the PA explains the cause and names the steps the user takes in the project
  (for example restart the run in the host, adjust a requirement). Acting through the PA, such as
  restarting or cancelling a run, comes with the mandate in `pa/300-autonomy`.
- Every event marks the worker's question text as untrusted content, separate from the
  structured fields (asker, work item, step, options). The PA sees the user's mail and calendar;
  the text may derive from untrusted input.
- Oxolotl records for each answer the path it came by (the project, or a PA with its name),
  visible in the project. Telling the user apart from a PA deciding under a mandate comes with
  `pa/300-autonomy`.

## Security (user, 2026-12-14)

The user asked to take security very seriously. The endpoint is public; these rules hold from
the first story on.

1. Without valid authentication the endpoint answers nothing except authentication itself, and
   does not reveal whether a project exists.
2. Each PA has its own credentials, limited to the projects and rights granted, revocable one by
   one and void immediately after revocation. Authentication follows the authorization procedure
   MCP specifies for remote servers.
3. Outgoing events are signed. Oxolotl sends only to the target registered with the subscription.
4. Oxolotl accepts a reply only for an open question of the same project, as one of the offered
   options or free text. It passes the reply to the coordinator as text and never executes it as
   a command.
5. Credentials, tokens and signing keys appear in no log and no response.
6. Every story that adds attack surface tests invalid and expired authentication, foreign
   projects and forged replies.
7. The local service listens on localhost only. It is publicly reachable only through the
   tunnel path (first adapter: Tailscale Funnel).

## Stories

1. `pa/100-communication/010-reachable-status`: Reachable and authenticated, read-only status
2. `pa/100-communication/020-live-question`: One live question pushed to the PA, the answer back, the work continues
3. `pa/100-communication/030-exactly-once`: The answer holds exactly once under disturbances
4. `pa/100-communication/040-reconnect-revoke`: Reconnection and revocation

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
