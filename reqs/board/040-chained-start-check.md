---
type: story
---
# Check that the end of a run can start the next run

## Goal
It is known, before the queue is built, whether a run's end can start the next run on both runners while every view is closed.

## Context
- The queue of the feature `board` rests on this assumption. It was not tried.
- Read in the code on 2026-12-17: `oxo run start` needs a session of the runner, and the coordinator's last `oxo run advance` or `oxo run finish` runs in one (`ownSession` in `src/logic/runner.contract/index.ts`). Open is whether the next run stays independent of the session that started it, above all with `runner.herdr`, where a worker is a child of the coordinator's terminal.
- Try it with throwaway projects and the cheapest models. No product code comes out of this story.

## Acceptance criteria
- [ ] For Orca, a trial shows whether a run started from the coordinator's session at the end of its run works to its end after that session is closed, with the oxolotl editor closed
- [ ] For the herdr app, the same trial has a result
- [ ] Both trials cover a start in the same checkout without a worktree, where the ending run must no longer count as working
- [ ] The facts file of each runner under `docs/` records the result with the commands used
- [ ] When a trial fails, the feature `board` names it and a proposed other trigger for the user to decide, and `board/050-queue` carries `needs-info`
