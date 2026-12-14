---
type: story
blocked_by: [pa/300-autonomy/010-mandate-proposal, pa/200-commissioning/030-proposal-approval]
---
# The PA starts, restarts, cancels and orders work under its mandate

## Goal
Under the garden mandate the PA starts runs for approved work, restarts a failed run, cancels a
run and orders approved work, each only when the mandate grants it, and a revoked mandate stops
further starts while the user's own work goes on.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Builds on `010-mandate-proposal` and on runs started through the host after approval
  (`pa/200-commissioning/030-proposal-approval`).
- Actions 2–4 of the catalog in `pa`. Action 5 (deciding new scope) stays with the user even
  under a mandate unless the mandate grants it; the garden mandate does not.
- Oxolotl checks the mandate before every task start, not only at run start, and records who
  triggered each run: the user or a PA under which mandate.
- Budgets come in `040-budget-limits`; this story checks only the mandate's actions and state.

## Why it fits a session
Four PA tools on existing run operations, one check before each task start, the trigger record
and revocation handling, with tests: about 8–10 files.

## Acceptance criteria
- [ ] Under a mandate granting it, the PA starts a run for approved work; the project shows that the PA started it under that mandate
- [ ] The PA restarts a failed run and cancels a running one when the mandate grants it, and changes the order of approved work when the mandate grants it
- [ ] Each of these actions without the grant, for work not yet approved, or without an active mandate is refused and changes nothing (tests)
- [ ] After revocation, runs the PA started under the mandate start no further tasks, running tasks finish, and the user can continue such a run in the project; runs the user started continue (tests)
- [ ] A revoked mandate still prevents further starts after a restart of the host (test)
- [ ] `npm run verify` passes
