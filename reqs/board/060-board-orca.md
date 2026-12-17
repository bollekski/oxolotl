---
type: story
blocked_by: [board/010-design, board/030-item-pipeline]
review: required
built: bf9b89d51ffdecddae250b8cd63aed0ed23454e6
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
  - evidence: test/plugin-ui/editor-head.test.ts selects Board and restores the saved page at 320 px.
- [x] Each item stands in exactly one of Open, In progress and Done, with the count in the column head; a test covers every combination of item and run state, an unmerged finished run included
  - evidence: test/plugin-ui/board.test.ts covers the delivery and run matrix including unmerged and externally merged worktrees. board-page.test.ts checks column totals.
- [x] A card in progress shows the steps of its pipeline, the current one with agent and duration
  - evidence: test/plugin-ui/board.test.ts shows build and verify, the current reviewer and eight minutes since dispatch. test/logic/runner-orca.test.ts reads dispatch.dispatchedAt.
- [x] Cards that need the user carry the frame of their strength and the reason in words, stand at the top and are counted in the column head; nothing pulses under reduced motion
  - evidence: test/plugin-ui/board.test.ts and board-page.test.ts check reasons, priority, count and the waiting frame. board/css.ts enables pulse only under prefers-reduced-motion: no-preference.
- [x] The board follows changes of work and agents without reloading
  - evidence: test/plugin-ui/board-page.test.ts updates a mounted board with new live and work data. views.ts forwards the map subscription and work changes. runs.board refreshes while visible.
- [x] The card sets the item's pipeline, for several selected cards at once, and shows `default` dimmed while none is set
  - evidence: test/plugin-ui/board-page.test.ts selects by Space and Ctrl-click and checks the dimmed default. test/plugin-worker/requirements.test.ts sets and unsets both pipelines through the work store.
- [x] Filters add todos and debts and narrow to an epic or feature; Done shows 20 items and more on request
  - evidence: test/plugin-ui/board.test.ts checks epic, feature, todo and debt filters and delivery order. board-page.test.ts expands 20 of 21 completed cards.
- [x] A click or Enter opens the same details as the list
  - evidence: test/plugin-ui/board-page.test.ts checks requirements.open with the item ID. The native title button handles Enter and click, as confirmed by the user.
- [x] Loading, empty, error and content are distinguishable; the view works by keyboard, at 320 CSS pixels, in English and German
  - evidence: test/plugin-ui/board-page.test.ts covers loading, retry, empty, content, keyboard and narrow sections in English and German. board/css.ts stacks flexible columns below 640 px. editor-head.test.ts restores Board at 320 px.
- [x] `possibilities.md` names the board, and `npm run verify` passes
  - evidence: skills/oxo-operator/possibilities.md describes Board. npm run verify passed typecheck, lint and all 2094 tests.
