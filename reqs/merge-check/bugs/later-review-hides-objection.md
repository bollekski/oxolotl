---
type: bug
review: required
built: c469f5b0ef3ab0b610c1dcd9d2a7775b309dec1d
verified: f39443d0c3451e698b211d2d209bd3991cff4cfe review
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
  - evidence: test/logic/run-merge-gate.test.ts 'blocks automatic merge after %s then %s and repeats both reviews': in both orders the delivery is unmet and no merge runs. test/cli/mark.test.ts 'keeps changes across review commits until the next build': verified is refused and leaves the file unchanged.
- [x] A fix round of a pipeline with several verify steps repeats each of them
  - evidence: The same test in test/logic/run-merge-gate.test.ts: the fix round adds fix-1, verify-1 after fix-1 and review-1 after verify-1.
- [x] A new build clears the objection, and the item is verified once every review of that build approves
  - evidence: The same test in test/logic/run-merge-gate.test.ts: a new build gives built, advance answers tasks_open while a review is open, then verified and one merge after both approvals.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1795 tests in 140 files pass.
