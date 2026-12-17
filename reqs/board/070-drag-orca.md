---
type: story
blocked_by: [board/020-run-settings, board/060-board-orca]
review: required
built: 2e9408298b83b3ca211874fa7d6d34774ae67192
verified: 98d427ec7a165d8c920be54b074bdbb706a11c6c review
---
# Dragging cards starts and merges work, in Orca

## Goal
The user starts work by moving a card, alone or as a group, and merges a finished run the same way.

## Context
- Decisions: feature `board`, "Dragging". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `rules.js`, `moves.js`), scenes `start`, `undo`, `refused`, `missing`, `pipeline`, `locked`, `talk`, `startError`, `select`, `mixed`, `direct`, `merge`, `groupMerge`, `conflict` in `board.html`.
- Starting is what `oxo run start` does today, its refusal of a second run without a worktree included (`requireIdleCheckout` in `src/logic/pipeline/start.ts`); merging is the action the page Runs has today.

## Acceptance criteria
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
