---
type: epic
---
# Release 2: a checked branch the user can trust

## Goal
A user agrees on a project and one change with the operator, starting from one sentence, a
specification or unsorted notes, and lets the factory produce a branch whose checks the user can
inspect and trust. The user merges. A fresh session shows what passed, what remains open and why
the branch can or cannot be merged.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), milestones M0, M1 and M2. The roadmap's other milestones are not part of this epic.

## Decisions (user, 2026-12-13)
- Scope is M0 (first supported journey), M1 (a branch whose checks can be trusted) and M2 (set
  up and change a project from its sources). Unattended batches (M4), deployment (M5) and
  measured improvement (M6) come after release-2.
- No new authorization concept: the user starting a run authorizes it. Approvals stay deferred
  (changed on 2026-12-15: the feature is deleted). Work marked `ready-for-human` stays visible
  and startable, because the user may go through it with an agent (changed on 2026-12-15).
- Execution rights: release-2 makes the limits of a run visible and keeps control records and
  evidence outside the builder's write authority. Isolation per role (credentials, network,
  file system) comes after release-2.
- Running without a host (feature `standalone`) comes after release-2. Release-2 binds nothing it
  adds to one host, so that a local runner and browser views can follow without rework (line
  "Independent" of `north-star.md`).
- The open stories on the shared pipeline and item checks moved here from release-1; release-1
  keeps its other open units and no longer blocks the features moved here.
- Every feature keeps the axolotl principle of `north-star.md`: it removes concepts or keeps
  their number. The roadmap's working terms (mandate, assignment, controlled executor) are not
  concepts of the product unless the user decides so.
- Added on 2026-12-13: a review of a completed feature (`release-2/025-feature-review`) and
  events of a run that the user attaches actions to (`release-2/065-run-hooks`). A hook only
  reacts; a step decides.
