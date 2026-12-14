---
type: epic
blocked_by: [pa, pa/400-delivery]
---
# Release 2: a checked branch the user can trust

## Goal
A user agrees on a project and one change with the operator, starting from one sentence, a
specification or unsorted notes, and lets the factory produce a branch whose checks the user can
inspect and trust. The user merges. A fresh session shows what passed, what remains open and why
the branch can or cannot be merged.

## Delivery order (user, 2026-12-14)

This epic follows `pa`. Its broader work on onboarding, review, merge, events, questions and
shaping can build on the first PA journey. That journey includes the project access,
authority checks, evidence and delivery needed for the garden app.

## Scope

- Source: `docs/software-factory-roadmap.md` (2026-12-13), M0, M1 and M2. General unattended
  batches, deployment to other targets and measured improvement remain outside this epic.
- The user starting a run authorizes it. General approvals stay deferred. Human-only work
  stays visible and never starts as an agent task.
- Keep control records and evidence outside the builder’s write authority. Isolation per role
  and standalone operation remain later work. Keep new capabilities independent of the host.
- The shared pipeline and item checks can proceed independently of release-1.
- The axolotl principle in `north-star.md` applies throughout. A hook reacts to an event.
  A step such as whole-feature review can change the outcome.
