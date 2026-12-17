---
type: story
blocked_by: [board/010-design, board/020-run-settings, board/030-item-pipeline, board/040-chained-start-check]
---
# Starts beyond the limit wait in a queue

## Goal
The user starts work whenever they think of it. What finds no free place waits and starts by itself.

## Context
- Decisions: feature `board`, "Queue". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `rules.js`), scenes `queue`, `reorder`, `withdraw`, `stopped`, `stoppedRun`, `direct`, `runs`, `compose` in `board.html`.
- Today `requireIdleCheckout` in `src/logic/pipeline/start.ts` refuses a second run without a worktree, and a parallel start launches all its runs at once.
- The queue is local data of the clone, like the records of its runs, and is no fact of a work item.
- If this exceeds a session, split off the page Runs and keep the start logic with the CLI together.

## Acceptance criteria
- [ ] A start beyond the limit, or a second one without a worktree, is queued instead of refused; `oxo run start` says so in text and JSON
- [ ] When a run ends successfully, the next one that can start does so without an open view, each with its own pipeline
- [ ] An item may be queued while its blockers work or wait; it starts once they are delivered, with a worktree once they are merged, and is refused when a blocker is neither
- [ ] After a run that was stopped, deferred or left unmet, or whose coordinator died, nothing new starts, running runs go on, and the queue names the cause
- [ ] The user lets a stopped queue go on, in the CLI and as the draft shows
- [ ] Waiting runs can be listed, reordered and withdrawn through `oxo`; withdrawing a blocker withdraws what depends on it and names it
- [ ] Two starts at the same moment neither exceed the limit nor start an entry twice, covered by a test
- [ ] The page Runs shows waiting runs above the running ones, and composing says before the start which runs will wait, in both hosts
- [ ] The domain model, the operator's concepts and `possibilities.md` describe the queue, and `npm run verify` passes
