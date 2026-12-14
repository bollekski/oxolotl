---
type: story
blocked_by: [pa/100-communication/010-reachable-status]
---
# Propose a mandate and confirm it in the project

## Goal
The PA proposes its translation of the user's words into a mandate; oxolotl checks it against the
runner, keeps it inactive, and only the user's confirmation in the project puts it in force.

## Context
The feature `pa/300-autonomy` holds the decisions of the interview and the section "Mandates"
in `pa` the mandate rules. Read both before building. The security rules of
`pa/100-communication` hold here too. Acceptance uses a test MCP client in the PA's place and
the garden app example.

- Builds on `pa/100-communication/010-reachable-status` (local service, PA authentication).
- The runner reports tokens and cost per session after the fact as `Measured` values
  (`src/logic/runner.contract/index.ts`, `src/logic/agent-catalog.contract/index.ts`). The
  Claude agent reports `totalCostUSD` also on a subscription, as a list-price equivalent; the
  Codex agent reports no cost (`src/logic/agent-catalog.builtin/usage-*.ts`). Whether a
  runner bills real money is a capability oxolotl must learn from the runner or treat as
  unknown.
- A mandate holds: project, permitted actions from the catalog in `pa`, permitted question
  kinds, soft limits (money, tokens, time) each with an optional period, its state (proposed,
  active, rejected, revoked) and the PA it belongs to.
- Storage: the local service, outside every repository and worktree.
- "Mandate" is a new domain term: add it to `GLOSSARY.md` and `docs/domain-model.md`.
- Design: deliberately without design; the host view is story `060-mandate-view`.

## Why it fits a session
One record type with its store in the service, one PA tool to propose and one to revoke, the
runner capability check, and one `oxo` command with four subcommands, with tests: about 8–10
files.

## Acceptance criteria
- [ ] The PA proposes a mandate for an authorized project; oxolotl stores it as proposed and it grants nothing (test)
- [ ] Each limit the selected runner does not support comes back with its reason, among them a money limit when the runner bills through a subscription or its billing is unknown; the mandate stays inactive until a new proposal drops or replaces that limit (tests)
- [ ] `oxo mandate show` in the project lists the proposed and active mandates with actions, question kinds, limits with their periods, the PA and the statement that the PA's own usage does not count
- [ ] `oxo mandate confirm <id>` activates a proposed mandate; `oxo mandate reject <id>` discards it
- [ ] No tool of the PA confirms, extends or changes a mandate; a change the PA proposes is a new proposal and leaves the active mandate as it is until confirmed (tests)
- [ ] `oxo mandate revoke <id>` and the PA's revoke tool end a mandate at once; afterwards it grants nothing (tests)
- [ ] A proposal for a project the PA is not authorized for, or with an action outside the catalog, is refused and stores nothing (tests)
- [ ] Mandates survive a restart of the host and the service, and no file in the repository or a worktree holds them (test)
- [ ] `GLOSSARY.md` and `docs/domain-model.md` define the mandate
- [ ] `npm run verify` passes
