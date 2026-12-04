---
type: story
blocked_by: [evolution/060-targeted-cases]
---
# Finished items replay with hidden tests

## Goal
Where targeted cases measure too weakly, a candidate is measured on finished items with the tests
of their accepted result hidden from the builder.

## Context
Concept: `docs/evolution.md` (Measuring a candidate). Cut this story only when the measures of
`evolution/060-targeted-cases` did not separate live step and candidate.

- A row references the item, its start commit (parent of `built`) and the accepted commit;
  nothing is copied.
- The operator fixes the project's test globs at setup.

## Acceptance criteria
- [ ] The project settings take test globs; setup asks for them
- [ ] A replay builds the item from its start commit without the hidden tests in the worktree
- [ ] After the build the hidden tests enter the worktree and run; the share green is measured
- [ ] The proposal shows the measures of live step and candidate per row
- [ ] `npm run verify` passes
