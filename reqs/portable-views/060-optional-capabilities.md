---
type: story
blocked_by: [portable-views/050-ui-facade]
---
# A view hides what its host cannot do

## Goal
A host without status bar or terminal focus runs the views without errors: the host reports its
optional capabilities and a view hides the controls that need a missing one.

## Context
- Optional capabilities: navigation (focus an agent's terminal, open the editor) and status
  (status bar); feature spec "Decisions".
- Orca reports both, so nothing changes there.
- Design: deliberately without design (Orca shows everything as today; a missing capability
  only removes its control).

## Acceptance criteria
- [ ] In Orca, the status bar and every jump to an agent's terminal work as before
- [ ] With a host that reports neither capability, the map and the live view show no jump control and the facade updates no status; a test checks both
