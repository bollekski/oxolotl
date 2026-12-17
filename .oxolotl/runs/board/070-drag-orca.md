# Run report of board/070-drag-orca

<!-- end-report:start -->
## End report

Dragging cards starts and merges work, in Orca

- Run: run_7b2c4d197eeb
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] Dropping an open card on In progress starts it with the pipeline and the worktree setting; undo within five seconds of a start leaves no run, branch or agent behind
  - evidence: test/plugin-ui/board-page.test.ts: starts a card by keyboard only after five seconds, with pipeline and worktree setting; undoes a start without asking for a run, so no run, branch or agent exists; a start that still counts down is sent when the host removes the editor
- [x] Several selected cards dropped together become one run, blockers first, in one frame with pipeline and progress; with different pipelines the board asks once and leaves the items unchanged
  - evidence: test/plugin-ui/board-moves.test.ts: starts a group blockers first; test/plugin-ui/board-page.test.ts: asks a mixed group once for its pipeline and sends no requirements.pipeline; frames a run of several items in the order it works them; board/cards.ts groupHead shows pipeline and progress
- [x] Dropping a `ready-for-human` card alone opens a talk and leaves the card in Open
  - evidence: test/plugin-ui/board-page.test.ts: opens a talk for a ready-for-human card, which stays in Open
- [x] A drop that is not allowed is refused before the release and names the reason: missing information, a blocker neither delivered nor dragged along, a missing pipeline, another working run without a worktree, a running card, a `ready-for-human` card among several, any other move
  - evidence: test/plugin-ui/board-moves.test.ts: a refused move names its reason (15 cases, with the titles of the cards at work and a blocker that is no card); test/plugin-ui/board-page.test.ts: says before the release what a drop does or why it is refused
- [x] Dropping a card on Done merges its run when only the merge is missing, the whole group included; a conflict names the files and leaves the card where it was
  - evidence: test/plugin-ui/board-moves.test.ts: merges the whole run when only the merge is missing, refuses an unmet review; test/plugin-ui/board-page.test.ts: merges a finished group as a whole and keeps it with the files of a conflict
- [x] A failed start names its cause and puts the card back
  - evidence: test/plugin-ui/board-page.test.ts: puts the card back with the cause of a failed start, at the top of Open
- [x] Every move works by keyboard too, as the draft shows, and is announced to assistive technology
  - evidence: test/plugin-ui/board-page.test.ts: start, selection, talk and merge run through Shift+ArrowRight and Space; start and merge are checked in the role=status notice; by reading: board/drag.ts uses one planMove for mouse and keys and announces every move and refusal
- [x] `npm run verify` passes
  - evidence: npm run verify on the fixed code: exit 0, 154 test files, 2126 tests passed

### Worker points

- choice (build): The board sends the start only when the five seconds are over — Undo then has nothing to clean up: no run, branch or agent exists yet. Closing the board within the five seconds cancels the start.
- choice (build): A finished run with an unmet review is refused on Done — The criterion merges only when nothing but the merge is missing; the page Runs still offers the merge.
- action (build): Drag cards on the Board in Orca: start, undo, a mixed group, a merge — The tests run without a real browser drag; the user accepts the UI by hand. deploy/ holds this build.
- choice (review): Fixed the review findings in the verify step and recorded verified — The task asked to fix the findings and finish the item; no finding is left, so no findings file was written
- choice (review): Leaving the Orca tab during the five seconds starts the run at once — Orca removes the editor with its tab; before, the countdown ended there and the start was lost without a word. A group that still waits for its pipeline does not start. If such a start fails, the reopened board does not show the cause
- choice (review): A blocker that does not stand in Open is named with "until it is merged" or "until it is done" — "Drag both together" is impossible for a feature or a card outside Open
- choice (review): Shift+click toggles one card, as Ctrl+click does; the draft selects a range — The feature decision only says that Ctrl or Shift click selects, and no criterion asks for the range
- action (review): Open Work > Board in Orca and try a drag, Undo, a refused drop and a merge — The fixed code is deployed. Mouse dragging was tested only against a fake DOM, and you accept the UI by hand

### Changed tests

- test/plugin-ui/board-page.test.ts: changed, 7 lines removed, 188 added

### Tasks

- task_86fb90714634 board/070-drag-orca build (completed) | Step: build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 38 tokens | Output: 16208 tokens | Cache read: 1591779 tokens | Cache write: 121689 tokens | Cost: 1.6506933 USD | Duration: 304811 ms | User messages: 0
- task_7ccecc8bf1c6 board/070-drag-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 34 tokens | Output: 19606 tokens | Cache read: 1378938 tokens | Cache write: 140315 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 478236 ms | User messages: 0
<!-- end-report:end -->
