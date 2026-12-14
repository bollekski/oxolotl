---
type: story
blocked_by: [pa/400-delivery/010-delivery-command, pa/100-communication/020-live-question]
---
# Ask for a delivery in the conversation and confirm it

## Goal
The user asks their PA for the current version of a project, receives the link or the failure
with its cause through the PA and confirms in the conversation that it works.

## Context
The feature `pa/400-delivery` holds the decisions, among them the two states **provided** and
**confirmed**. The security rules of `pa/100-communication` hold. This story builds on the
delivery of `010-delivery-command` and the event and reply path of
`pa/100-communication/020-live-question`.

- Asking for a delivery is an additional right under requirement 3 of `pa/100-communication`:
  the user grants it explicitly, per project. It is no mandate action; the PA relays the user's
  request and decides nothing itself.
- The failure cause comes from the project's command and is untrusted content; it may contain
  anything the command printed. Credentials must not reach the PA (security rule 5 of
  `pa/100-communication`).
- Without an answer the delivery stays provided. A notification alone never confirms it.
- Acceptance uses a test MCP client in the PA's place, so a run can build it unattended.

## Why it fits a session
One grant, two tools (request, confirm), one event type on the existing path and the project's
view of the state: about 6–10 files with tests.

## Acceptance criteria
- [ ] Without the grant to request deliveries, the request tool is refused and starts nothing; after the user grants it for the project, the same request starts the project's delivery once
- [ ] After a provided delivery the PA receives an event with the project, the revision and the address; after a failed one an event with the cause, marked as untrusted content and separate from the structured fields
- [ ] The confirm tool turns the provided delivery into confirmed; the project shows the state, the time and that the confirmation came through the PA with its name
- [ ] A failed delivery cannot be confirmed; confirming it is refused and changes nothing
- [ ] A request or confirmation for another project, without valid credentials or with expired credentials is refused and changes nothing (tests)
- [ ] No event or response carries a credential, token or signing key, also when the delivery command printed one (test)
- [ ] `npm run verify` passes
