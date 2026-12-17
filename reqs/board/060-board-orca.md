---
type: story
blocked_by: [board/010-design, board/030-item-pipeline]
review: required
built: bf9b89d51ffdecddae250b8cd63aed0ed23454e6
verified: 884a5de44decb41515a77e19f8f1a1c1f8ec3013 review
---
# The board shows the work by its state, in Orca

## Goal
The user sees at a glance what is open, what is being worked on, what is done and what needs them.

## Context
- Decisions: feature `board`, "Board" and "Look". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `sample.js`), scenes `board`, `menu`, `detail`, `history`, `select`, `group`, `failed`, `conflict`, `loading`, `empty`, `error` in `board.html`.
- The state is derived on every read and never stored. A run in a worktree records `built` and its verdict on its own branch, so the project's checkout learns them only with the merge: the column comes from the work store and the runs together.
- Reuse the live data of the map (`src/host/plugin-ui/map/live-model.ts`), the run list and the details of the list.
- Dragging follows in `board/070-drag-orca`.

## Acceptance criteria
- [x] Work offers Board beside Map and List, and the editor reopens in the view used last
  - evidence: test/plugin-ui/editor-head.test.ts picks Board beside Map and List and reopens the saved page board, also at 320 px; editorPages holds board, so the editor state stores it
- [x] Each item stands in exactly one of Open, In progress and Done, with the count in the column head; a test covers every combination of item and run state, an unmerged finished run included
  - evidence: test/plugin-ui/board.test.ts checks laneOf for 12 item states times 9 run states, the finished unmerged run included; board-page.test.ts checks the count in the Done head
- [x] A card in progress shows the steps of its pipeline, the current one with agent and duration
  - evidence: test/plugin-ui/board.test.ts checks build and verify, the current step, its agent and 8 minutes since its dispatch; runner-orca.test.ts reads dispatch.dispatchedAt
- [x] Cards that need the user carry the frame of their strength and the reason in words, stand at the top and are counted in the column head; nothing pulses under reduced motion
  - evidence: board.test.ts checks the reasons, waiting against calm and marked cards first; board-page.test.ts checks the b-wait frame and the count in the head; board/css.ts animates only under prefers-reduced-motion: no-preference
- [x] The board follows changes of work and agents without reloading
  - evidence: board-page.test.ts changes a mounted board with new live and work data; views.ts forwards both; runs.board is asked again every 5 s while the board is visible
- [x] The card sets the item's pipeline, for several selected cards at once, and shows `default` dimmed while none is set
  - evidence: board-page.test.ts selects with Space and Ctrl-click, saves one pipeline for both cards, shows default as b-unset and keeps a choice made while another request runs; test/plugin-worker/requirements.test.ts sets and unsets it in the work store
- [x] Filters add todos and debts and narrow to an epic or feature; Done shows 20 items and more on request
  - evidence: board.test.ts filters by epic, feature, todos and debts; board-page.test.ts shows 20 of 21 done cards, then all
- [x] A click or Enter opens the same details as the list
  - evidence: board-page.test.ts checks that a click sends requirements.open, the request of the list, with the item ID; the card title is a native button, so Enter clicks it
- [x] Loading, empty, error and content are distinguishable; the view works by keyboard, at 320 CSS pixels, in English and German
  - evidence: board-page.test.ts covers loading, error with retry, empty and content, Space selection, the folded sections of a narrow pane, in English and German; checked by reading: board/css.ts stacks the lanes below 640 px with shrinking columns and wrapping rows
- [x] `possibilities.md` names the board, and `npm run verify` passes
  - evidence: skills/oxo-operator/possibilities.md names the Board in the host table and describes it; npm run verify passed with 2097 tests on the fixed code
