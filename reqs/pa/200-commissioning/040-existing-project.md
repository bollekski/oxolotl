---
type: story
blocked_by: [pa/200-commissioning/030-proposal-approval]
---
# A change to an existing project from a conversation

## Goal
The user says "I want to plan irrigation too", the PA brings it to the garden app, and the user
sees new and revised requirements before anything existing changes.

## Context
The feature `pa/200-commissioning` holds the spec, the decisions on route, proposal and
prerequisites, and the acceptance of the whole feature. Read it before building. The security
rules of `pa/100-communication` hold here too. The PA used for acceptance is the user's PA (first
adapter: OpenAI Dots through MCP) and the garden app example.

- Builds on `030-proposal-approval`: the proposal and its approval.
- Selection rules in the spec: a PA authorized for several projects proposes one and waits for
  confirmation; a PA authorized for one project uses it when the request clearly belongs there;
  an ambiguous assignment is always asked before material goes to a project.
- The outcome is "shape a change in an existing project" on the same route as a new project.
- Revisions to existing requirements are part of the proposal; its approval puts them in force.

## Why it fits a session
Project selection, a second outcome on the existing route, and revisions held in the proposal,
with tests: about 6–10 files.

## Acceptance criteria
- [ ] A PA authorized for several projects names the garden app and sends the request only after the user confirms; a PA authorized for the garden app alone sends a clear request there directly
- [ ] A request that fits two projects sends nothing until the user chooses
- [ ] Shaping adds the irrigation requirements to the garden app through the question path of `020-setup-in-conversation`, without asking what the project's records settle
- [ ] Revisions to existing requirements and their effects on dependencies appear in the proposal; until approval the existing requirements and decisions stay in force unchanged (test)
- [ ] Approval puts the revisions in force and starts development; a request for changes leaves the existing requirements as they were
- [ ] `npm run verify` passes
