---
type: story
blocked_by: [board/070-drag-orca]
---
# The board in the herdr app

## Goal
A user of the herdr app gets the same board, dragging included.

## Context
- Decisions: feature `board`. Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `rules.js`, `moves.js`), every scene of `board.html`, redrawn with the app's kit as `.claude/rules/ui-herdr-app.md` requires.
- The models of `board/060-board-orca` and `board/070-drag-orca` are shared; this story adds the native view.

## Acceptance criteria
- [ ] The board shows the same columns, cards, steps, marks, filters and details as in Orca, from the same models
- [ ] Starting, grouping, reordering, withdrawing and merging by dragging work as in Orca, with the same refusals, undo and keyboard way
- [ ] Loading, empty, error and content are distinguishable, in English and German
- [ ] `possibilities.md` names no difference between the hosts for the board, or names the one that remains
- [ ] `npm run verify` passes
