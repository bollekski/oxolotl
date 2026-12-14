---
type: feature
---
# Delegate work across projects within confirmed mandates

## Goal
The PA coordinates priorities across projects and answers delegated questions. Oxolotl
checks authority, runner capabilities and remaining budgets before starting work.
The mandate rules and garden app example in `pa` apply.

## First demonstration
The user confirms the PA’s interpretation of the garden app mandate. A product decision
still reaches the user. A competing project cannot spend the garden budget. A revoked
mandate or exhausted limit prevents further starts, including after a restart.

## Scope
Before confirmation and again at each start, check the selected runner’s actual capabilities.
Distinguish delayed measurements and missing data. Explain unsupported limits and offer
alternatives as agreed in `pa`. Never count unknown usage as zero.

Keep human-only work out of agent tasks. Bind each start to the work and limits the user
authorized. Check for changes or revocation before further starts. Protect the record of
authority and decisions from the builder.

## Decisions (user interview, 2026-12-14)

The mandate rules in `pa` (section "Mandates") record the product rules; this section adds what
the stories need.

- Budget scope: a limit counts only the factory's work under the mandate, never the PA's own
  usage at its provider and never runs the user starts. At confirmation the PA says so.
- Deciders: the mandate is the one concept for deciding in the user's place; the PA and the
  deputy agent of `release-2/120-run-questions` are deciders under it. This feature builds the
  PA; the deputy comes with 120.
- Actions: the catalog of five actions in `pa`. The garden mandate grants answering
  `technical` questions, starting runs for approved work, restarting and cancelling runs and
  ordering approved work, not deciding new scope.
- Question kind: the asker marks it; a question without a kind or with an unclear one goes to
  the user. Oxolotl refuses an answer under a mandate for a kind the mandate does not grant.
  This also settles how 120 recognizes a class of questions.
- No hard limits. Every limit is soft (reason in `pa`). Money counts only spend actually
  billed; on a subscription or unknown billing a money limit is unsupported.
- Committed and late usage, changes during a run: oxolotl checks mandate and limits before
  every task start, not only at run start. A finished task without a measurement counts as
  unknown and blocks further starts under that limit until it arrives or the user decides. A
  limit lowered below the usage so far starts nothing further; running tasks finish.
- Revocation: runs the PA started under the mandate start no further tasks; the user can
  continue them in the project. Runs the user started continue. Open questions the PA could
  have answered return to the user (requirement 10 of `pa/100-communication`).
- Periods: a limit can carry a period; counting restarts each period. The mandate lasts until
  revoked.
- Across projects: one mandate per project with its own limits; no shared budgets. The PA
  orders work across projects.
- Storage (architecture): mandates and the decision record live in the local service on the
  user's machine, outside every repository and worktree; only the service writes them.
  Outlook: signed in the repository, with a key outside it.
- Confirmation: only in the project. A PA cannot confirm, extend or change its own mandate.
  Outlook: a one-time confirmation link opened from the phone.
- Surface: first an `oxo` command in the host terminal (show, confirm, reject, revoke, list
  decisions); a host view follows once its draft exists.
- Inspecting a decision: the record keeps question, options, recommendation, answer, reason,
  PA name and mandate. The PA reports on request and grouped, without interrupting. An
  objection is recorded as a correction and undoes nothing.

## Acceptance

Stories 010–050 are checked against a test MCP client in the PA's place, so a run can build them
unattended. Story 070 is the demonstration with the user's PA.

## Stories

1. `pa/300-autonomy/010-mandate-proposal`: Propose a mandate and confirm it in the project
2. `pa/300-autonomy/020-delegated-answers`: The PA answers the questions its mandate grants
3. `pa/300-autonomy/030-mandate-starts`: The PA starts, restarts, cancels and orders work under its mandate
4. `pa/300-autonomy/040-budget-limits`: Soft limits stop further starts
5. `pa/300-autonomy/050-decision-report`: Delegated decisions are reported and can be objected to
6. `pa/300-autonomy/060-mandate-view`: Mandates and delegated decisions in a host view
7. `pa/300-autonomy/070-garden-acceptance`: The garden mandate with the user's PA
