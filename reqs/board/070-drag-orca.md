---
type: story
blocked_by: [board/020-run-settings, board/060-board-orca]
review: required
---
# Dragging cards starts and merges work, in Orca

## Goal
The user starts work by moving a card, alone or as a group, and merges a finished run the same way.

## Context
- Decisions: feature `board`, "Dragging". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `rules.js`, `moves.js`), scenes `start`, `undo`, `refused`, `missing`, `pipeline`, `locked`, `talk`, `startError`, `select`, `mixed`, `direct`, `merge`, `groupMerge`, `conflict` in `board.html`.
- Starting is what `oxo run start` does today, its refusal of a second run without a worktree included (`requireIdleCheckout` in `src/logic/pipeline/start.ts`); merging is the action the page Runs has today.

## Acceptance criteria
- [ ] Dropping an open card on In progress starts it with the pipeline and the worktree setting; undo within five seconds of a start leaves no run, branch or agent behind
- [ ] Several selected cards dropped together become one run, blockers first, in one frame with pipeline and progress; with different pipelines the board asks once and leaves the items unchanged
- [ ] Dropping a `ready-for-human` card alone opens a talk and leaves the card in Open
- [ ] A drop that is not allowed is refused before the release and names the reason: missing information, a blocker neither delivered nor dragged along, a missing pipeline, another working run without a worktree, a running card, a `ready-for-human` card among several, any other move
- [ ] Dropping a card on Done merges its run when only the merge is missing, the whole group included; a conflict names the files and leaves the card where it was
- [ ] A failed start names its cause and puts the card back
- [ ] Every move works by keyboard too, as the draft shows, and is announced to assistive technology
- [ ] `npm run verify` passes
