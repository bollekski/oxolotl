# Run report of merge-check/bugs/later-review-hides-objection

<!-- end-report:start -->
## End report

# A later positive review hides an earlier objection

- Run: run_1078ac562792
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] After one review records changes and another records verified for the same build, in either order, the item is not delivered and the automatic merge does not run
  - evidence: test/logic/run-merge-gate.test.ts 'blocks automatic merge after %s then %s and repeats both reviews': in both orders the delivery is unmet and no merge runs. test/cli/mark.test.ts 'keeps changes across review commits until the next build': verified is refused and leaves the file unchanged.
- [x] A fix round of a pipeline with several verify steps repeats each of them
  - evidence: The same test in test/logic/run-merge-gate.test.ts: the fix round adds fix-1, verify-1 after fix-1 and review-1 after verify-1.
- [x] A new build clears the objection, and the item is verified once every review of that build approves
  - evidence: The same test in test/logic/run-merge-gate.test.ts: a new build gives built, advance answers tasks_open while a review is open, then verified and one merge after both approvals.
- [x] `npm run verify` passes
  - evidence: npm run verify on the reviewed code: typecheck and lint pass (one existing warning in mods/oxolotl/main.js), 1795 tests in 140 files pass.

### Changed tests

- test/cli/mark.test.ts: changed, 2 lines removed, 6 added
- test/logic/run-merge-gate.test.ts: changed, 2 lines removed, 73 added

### Tasks

- task_17e7d6707315 merge-check/bugs/later-review-hides-objection build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 51879 tokens | Output: 5449 tokens | Cache: 1558380 tokens | Cost: not available (agent did not report costs) | Duration: 299683 ms | User messages: 0
- task_83d71f4f3701 merge-check/bugs/later-review-hides-objection review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 22 tokens | Output: 8955 tokens | Cache: 744189 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 300940 ms | User messages: 0
<!-- end-report:end -->
