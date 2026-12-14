---
type: story
blocked_by: [pa/100-communication/010-reachable-status]
---
# A new project from a conversation

## Goal
On a walk the user asks their PA for an app to plan their garden and gets a new private project on
their machine, created and set up from that request, without opening a terminal to start it.

## Context
The feature `pa/200-commissioning` holds the spec, the decisions on route, proposal and
prerequisites, and the acceptance of the whole feature. Read it before building. The security
rules of `pa/100-communication` hold here too. The PA used for acceptance is the user's PA (first
adapter: OpenAI Dots through MCP) and the garden app example.

- Route decision: the PA requests the outcome "new project"; oxolotl records the commission (the
  request and the answers the PA clarified) with the project. Story `020-setup-in-conversation`
  resumes the work from that record.
- Today the operator starts in a host workspace with a skill (`OperatorTarget` in
  `src/host/ui-facade.contract/project-settings.ts`, launch in `src/host/ui-facade/project-settings.ts`).
  Setup step 1 reflects a request that already answers the North Star question
  (`skills/oxo-setup/SKILL.md`).
- The workspaces contract only lists workspaces. The first host registers a repository with
  `orca repo add --path <repo> --json` (`docs/orca-facts.md`).
- Creating projects is new attack surface on the public endpoint: security rule 6 of
  `pa/100-communication` applies.
- Interim: setup's questions are answered in the host terminal. Story 020 moves them to the PA.

## Why it fits a session
One new tool with its grant, project creation in one folder, host registration and one operator
launch, with tests: about 6–10 files. Questions through the PA come in the next story.

## Acceptance criteria
- [ ] The user grants the PA once and explicitly the right to create projects in one agreed folder on their machine; without that grant a request for a new project is refused and creates nothing (test)
- [ ] On "Build me an app to plan my garden" with the answers the PA clarified, oxolotl creates a private Git repository in the agreed folder, registers it with the host and initializes oxolotl there; the project appears in the host
- [ ] The new project is authorized for the requesting PA alone; the PA reads its status as in `pa/100-communication/010-reachable-status`
- [ ] oxolotl records the request and the clarified answers with the project; the operator starts setup with them and reflects the request back instead of asking the North Star question again
- [ ] A project name that leaves the agreed folder (path separator, `..`, absolute path) or names an existing folder is refused and changes nothing (tests)
- [ ] A request without valid or with expired credentials is refused and creates nothing (test)
- [ ] No run starts
- [ ] `npm run verify` passes
