---
type: story
blocked_by: [pa/200-commissioning/020-setup-in-conversation]
---
# Product proposal and approval in the conversation

## Goal
The user hears what they would get, approves it in the conversation, and development starts on
exactly what was proposed.

## Context
The feature `pa/200-commissioning` holds the spec, the decisions on route, proposal and
prerequisites, and the acceptance of the whole feature. Read it before building. The security
rules of `pa/100-communication` hold here too. The PA used for acceptance is the user's PA (first
adapter: OpenAI Dots through MCP) and the garden app example.

- Builds on `020-setup-in-conversation` (shaped requirements, operator questions through the PA).
- Decision: the product proposal names the outcome, the estimated duration and cost, the
  functions, the key decisions, the exclusions and any drafts shaping produced. Every requirement
  and the technical approach are available on request.
- Decision (user, 2026-12-14): each figure of the estimate names its basis. Without a basis the
  proposal says that no estimate is possible instead of giving a number.
- Without a mandate only the user's explicit approval starts development (`pa/300-autonomy`
  brings mandates). Runs start through the host (decision in `pa`).
- Proposal: the approval is an open question of the project with the options "approve" and
  "request changes", on the question path of `pa/100-communication`.

## Why it fits a session
One proposal built from the shaped requirements, one approval and one run start, with tests:
about 6–10 files.

## Acceptance criteria
- [ ] After shaping, the PA presents the proposal: outcome, functions, key decisions, exclusions, and estimated duration and cost, each with its basis or the statement that no estimate is possible; drafts appear only when shaping produced them
- [ ] Asked, the PA gives every requirement and the technical approach
- [ ] The user approves in conversation; development of the proposed requirements starts in the host, and the project shows that the approval came through the PA with its name
- [ ] The user asks for changes: preparation returns to shaping, a new proposal follows, and the old one can no longer be approved
- [ ] When the requirements change after a proposal, an approval of that proposal is refused and starts nothing (test)
- [ ] Without approval no run starts, also after a restart of the host (test)
- [ ] `npm run verify` passes
