---
type: bug
review: required
built: c469f5b0ef3ab0b610c1dcd9d2a7775b309dec1d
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
- [x] After one review records changes and another records verified for the same build, in either order, the item is not delivered and the automatic merge does not run
  - evidence: test/logic/run-merge-gate.test.ts checks both verdict orders, unmet delivery and zero automatic merges. test/cli/mark.test.ts covers different review commits on one build.
- [x] A fix round of a pipeline with several verify steps repeats each of them
  - evidence: test/logic/run-merge-gate.test.ts asserts the fix-1, verify-1 and review-1 tasks with their dependencies.
- [x] A new build clears the objection, and the item is verified once every review of that build approves
  - evidence: test/logic/run-merge-gate.test.ts observes built after rebuilding, tasks_open during review, then verified and one automatic merge after both approvals.
- [x] `npm run verify` passes
  - evidence: npm run verify passed typecheck, lint and all 1795 tests across 140 files.
