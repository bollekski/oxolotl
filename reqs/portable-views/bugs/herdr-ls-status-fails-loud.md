---
type: bug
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
- [ ] An `hc ls` entry whose `status` is neither absent, null nor a string makes the agent list fail with an error that names `hc ls` and the next step
- [ ] Entries without status are still left out, and the agents of the other entries are listed as before
