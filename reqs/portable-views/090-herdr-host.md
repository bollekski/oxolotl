---
type: story
blocked_by: [portable-views/080-local-server, portable-views/010-spike-host-facts, exchangeable-runner/080-runner-herdr]
---
# On herdr the browser shows agents live

## Goal
A user who runs oxolotl on herdr sees in the browser which agents work where, in which state and
on which item, and jumps to an agent's pane.

## Context
- Measured facts: story 010. Runner: `exchangeable-runner/080`.
- herdr implementations of workspaces, session observation and navigation; status stays
  missing.
- Design: deliberately without design (the map and live view as in Orca).

## Acceptance criteria
- [ ] With a run on herdr, the map in the browser shows its agents, their states and focus badges, and updates within the interval of Orca's map
- [ ] Choosing an agent focuses its herdr pane
- [ ] `herdr` appears only in the Host adapter and `docs/herdr-facts.md`; `test/architecture/neutrality.test.ts` passes
- [ ] `docs/live-check/portable-views-090-herdr-host.md` lists the click steps
