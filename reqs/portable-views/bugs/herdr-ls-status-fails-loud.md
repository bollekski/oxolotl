---
type: bug
built: 2eb0d158f0c5d298e2d35875b0b467a11f448301
verified: f7e3921 review-opus
---
# A malformed status in hc ls silently hides an agent from the herdr observation

## Context
- Found outside the scope of the review of portable-views/090-herdr-host (run file of 090,
  "Outside this review"). The observation of the herdr app's agents
  (`src/logic/runner.herdr/session-observation.ts`, `agentsOf`) keeps only the terminals whose
  `hc ls` entry carries `status` as a string and drops every other entry before `hc get`.
- `hc ls` lists `status` as a string or leaves it out while the program reports none
  (`docs/herdr-facts.md`, "oxolotl's host binding"). Any other value is an answer oxolotl does not
  know and must fail loud with the command and the next step, as `hc get` does
  (`src/logic/runner.herdr/status.ts`).

## Acceptance criteria
- [x] An `hc ls` entry whose `status` is neither absent, null nor a string makes the agent list fail with an error that names `hc ls` and the next step
  - evidence: test/herdr-app/host.test.ts "refuses the status … of an hc ls entry instead of leaving the agent out" (record and number, passed at f7e3921); session-observation.ts reportsStatus throws changedAnswer naming hc ls and "measure it again for docs/herdr-facts.md"
- [x] Entries without status are still left out, and the agents of the other entries are listed as before
  - evidence: test/herdr-app/host.test.ts "leaves out an hc ls entry whose status is null" and "shows the agents of the project's space with herdr's states and leaves shells out" (passed at f7e3921)
