---
type: bug
review: required
---
# # A later positive review hides an earlier objection

## Goal
An objection of one review stands until the next build, whatever another review of the same build
says.

## Context
- An item holds one verdict: `oxo verified` removes `changes` (`src/logic/work/mark.ts`). With two
  verify steps, the second one's approval hides the first one's objection, and an automatic merge
  goes through.
- A fix round repeats only the last verify step (`finalVerifyStep` in
  `src/logic/pipeline/plan.ts`), so the review that objected never checks the fix.
- Found by reading the code on 2026-12-15. No pipeline of this repository has two verify steps;
  `north-star.md` offers several reviews as a choice.

## Acceptance criteria
- [ ] After one review records changes and another records verified for the same build, in either order, the item is not delivered and the automatic merge does not run
- [ ] A fix round of a pipeline with several verify steps repeats each of them
- [ ] A new build clears the objection, and the item is verified once every review of that build approves
- [ ] `npm run verify` passes
