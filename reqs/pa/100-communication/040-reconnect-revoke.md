---
type: story
blocked_by: [pa/100-communication/030-exactly-once]
---
# Reconnection and revocation

## Goal
After being offline the PA picks up exactly what is still current, and when the user revokes its
access, it immediately loses every read and reply while the work goes on.

## Context
The feature `pa/100-communication` holds the spec, the security rules, the shaping decisions
and the PA trial of 2026-12-13. Read them before building. The PA used for acceptance is the
user's PA (first adapter: OpenAI Dots through MCP; the user's PA is called Freddy) and the
garden map example project.

- Builds on `030-exactly-once`.
- While the user's machine is off nothing reaches the PA; on reconnection this story applies
  (requirement 11).
- No mandate exists at this stage; delegated decisions that pause on revocation come with
  `pa/300-autonomy`.

## Why it fits a session
Two behaviours at the connection's edges, both on the service and subscription built before.

## Acceptance criteria
- [ ] While the PA is disconnected the user answers the question in the project; after reconnecting the PA receives the current run status and still-open questions, and does not present the answered one
- [ ] After the machine was off, the PA receives the current status on reconnection, without the events it missed being replayed as new prompts
- [ ] The user revokes the PA's access to the project: status reads, events and replies through that PA stop at once, pending retries included, and its credentials fail (tests)
- [ ] After revocation the run continues and the open question can still be answered in the project
- [ ] While a PA is connected to the project, another PA's connection to it is refused; after revocation another PA can connect (test)
- [ ] The story records what the PA could see before connecting, after consent, after authorizing the project and after revocation
- [ ] `npm run verify` passes
