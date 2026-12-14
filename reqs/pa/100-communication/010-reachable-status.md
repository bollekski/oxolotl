---
type: story
---
# Reachable and authenticated, read-only status

## Goal
Away from the terminal, the user asks their PA about a project and gets its current status, over
a public endpoint that admits only the authenticated PA.

## Context
The feature `pa/100-communication` holds the spec, the security rules, the shaping decisions
and the PA trial of 2026-12-13. Read them before building. The PA used for acceptance is the
user's PA (first adapter: OpenAI Dots through MCP; the user's PA is called Freddy) and the
garden map example project.

- Today the PA reached the project only through its computer access (trial of 2026-12-13). This
  story replaces that with a local MCP service on the user's machine, reachable over public HTTPS
  (first adapter: Tailscale Funnel, decision in `pa`).
- The service offers reading only. Events, replies and revocation come in later stories.
- Feasibility question from the review: can the PA connect with project access alone, without
  computer access? This story answers it.
- `oxo next --json` already separates actionable work, human decisions and blocked work; the
  PA trial showed the PA can use that distinction.

## Why it fits a session
One new service with authentication, project selection and one status read, plus its tests. No
change to pipeline or runner.

## Acceptance criteria
- [ ] The service listens on localhost only; the PA reaches it over the public HTTPS tunnel path, and a request to the machine's other addresses gets no answer
- [ ] A request without valid, or with expired, credentials receives only the authentication response; it reveals neither project names nor whether a project exists (tests)
- [ ] The user connects the PA once following the MCP authorization procedure for remote servers; the consent shows which data crosses the boundary (project names and short descriptions, project status) and grants no decision rights or access to the computer, files, source code or internal logs
- [ ] After consent the PA lists project names and short descriptions; the user selects and authorizes the garden project in conversation, or gives the PA a connection link from that project
- [ ] Asked "how is the garden map going?", the PA tells what is done, in progress, blocked and why, what needs the user, and what failed and why, with the steps the user takes in the project
- [ ] A request for a project the PA was not authorized for is refused like an unknown project (test)
- [ ] Credentials and tokens appear in no log and no response (test)
- [ ] The story records whether the PA connected with project access alone, without computer access
- [ ] `npm run verify` passes
