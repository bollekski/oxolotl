---
type: story
blocked_by: [pa/400-delivery/020-delivery-in-conversation, pa/400-delivery/030-checked-revision, pa/400-delivery/040-no-double-delivery]
disposition: ready-for-human
---
# Deliver famOS through the user's PA

## Goal
The first demonstration of `pa/400-delivery` runs with the user's PA (first adapter: OpenAI Dots
through MCP) and famOS, and the story records what it showed.

## Context
The feature `pa/400-delivery` holds the decisions and the first demonstration. famOS is an existing
project with its own delivery command (`famOS --deploy`); it serves the delivered version in the
user's tailnet. Setting famOS up with oxolotl, including its `deliver` setting, is a
prerequisite outside this repository.

- Stories 010–040 were checked against fake commands and a test MCP client; this story checks
  the same with the real PA and a real delivery.

## Why it fits a session
One guided trial with the user; no code unless the trial finds a defect, which becomes a bug.

## Acceptance criteria
- [ ] On a walk the user asks the PA for the current version of famOS; the PA requests the delivery and sends the link once it is provided
- [ ] The user opens famOS on their phone from the link and confirms in the conversation that it works; the project shows the delivery as confirmed through the PA
- [ ] A delivery made to fail (for example an unchecked revision or a failing delivery command) reaches the user with its cause and is not reported as working
- [ ] The story records each result with its date
