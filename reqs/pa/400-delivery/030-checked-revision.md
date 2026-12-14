---
type: story
blocked_by: [pa/400-delivery/010-delivery-command]
disposition: needs-info
---
# Deliver only a checked revision

## Goal
Oxolotl delivers a revision only with evidence that the project's required checks passed for
exactly that revision, kept outside the builder's write access. Missing or failed checks prevent
delivery and the user sees why.

## Context
Waits for open point 1 in `.oxolotl/open-points.md`: what makes a revision checked. The
feature `pa/400-delivery` lists the ways shown to the user under "Open decisions". Once the user decides,
write the outcome, the context and the criteria here and remove `needs-info`.

## Why it fits a session
To be judged once the decision is made; the smallest way shown (the local service runs the
`verify` commands on a clean checkout and keeps the result) fits one session.

## Acceptance criteria
- [ ] A delivery whose required checks failed or are missing for the revision is refused, starts nothing and names the missing or failed check
- [ ] `npm run verify` passes
