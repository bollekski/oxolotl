---
type: story
blocked_by: [board/010-design, board/030-item-pipeline, board/050-queue]
---
# The board shows the work by its state, in Orca

## Goal
The user sees at a glance what is open, what is being worked on, what is done and what needs them.

## Context
- Decisions: feature `board`, "Board" and "Look". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `sample.js`), scenes `board`, `menu`, `detail`, `history`, `select`, `group`, `queue`, `stopped`, `conflict`, `loading`, `empty`, `error` in `board.html`.
- The state is derived on every read and never stored. A run in a worktree records `built` and its verdict on its own branch, so the project's checkout learns them only with the merge: the column comes from the work store and the runs together.
- Reuse the live data of the map (`src/host/plugin-ui/map/live-model.ts`), the run list and the details of the list.
- Dragging follows in `board/070-drag-orca`.

## Acceptance criteria
- [ ] Work offers Board beside Map and List, and the editor reopens in the view used last
- [ ] Each item stands in exactly one of Open, In progress and Done, with the count in the column head; a test covers every combination of item and run state, an unmerged finished run included
- [ ] A card in progress shows the steps of its pipeline, the current one with agent and duration; a waiting card shows that it waits and for what
- [ ] Cards that need the user carry the frame of their strength and the reason in words, stand at the top and are counted in the column head; nothing pulses under reduced motion
- [ ] The board follows changes of work and agents without reloading
- [ ] The card sets the item's pipeline, for several selected cards at once, and shows `default` dimmed while none is set
- [ ] Filters add todos and debts and narrow to an epic or feature; Done shows 20 items and more on request
- [ ] A click or Enter opens the same details as the list
- [ ] Loading, empty, error and content are distinguishable; the view works by keyboard, at 320 CSS pixels, in English and German
- [ ] `possibilities.md` names the board, and `npm run verify` passes
