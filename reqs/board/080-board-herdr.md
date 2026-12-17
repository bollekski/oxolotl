---
type: story
blocked_by: [board/070-drag-orca]
review: required
built: 501bc564b2f94638331b6a1b858fc758f2889a22
---
# The board in the herdr app

## Goal
A user of the herdr app gets the same board as in Orca, dragging included.

## Context
Decisions: feature `board`, its section "In the herdr app" included. Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`, `rules.js`, `moves.js`), every scene of `board.html`, redrawn with the app's kit as `.claude/rules/ui-herdr-app.md` requires.

The built board in `src/host/plugin-ui/board/` carries every correction the user made after seeing it. Where it and the draft differ, the built board wins. Its filter is the one to build; `board/090-scope-filter` replaces it later.

### Corrections the user already made in Orca
Build these from the start:
- A bug carries the bug icon of the list, not the word. The icon has a tooltip.
- The choice for the period of Done ("Done: this week") stands in the toolbar beside the other filters, not in the column.
- The filter by epic and feature lists each feature indented under its epic.
- The three columns are equally tall, whatever they hold.
- The pipeline menu of a card floats over the board and moves nothing.
- Only a card whose agent waits for the user has the pulsing frame. Every other reason has a colored sign before its text and the normal border; a missing merge has the branch symbol as its sign.
- The board is there at once when the user switches to it: its data is read before, as `main.js` does for Runs. It asks `pipelines.list`, as Orca's board does, not `pipelines.setups`, which also looks for the installed agents and is slower.
- While a card is dragged, its place stays as an empty dashed frame, one for each card dragged along. The column that takes it lights up as a whole and shows a dashed place of the card's height with the text of the move. A refusing column does not light up and shows only the reason, in the warning color, without a place.
- The text of a move stands only in the column and goes with the drag. No line above the board.
- Messages after an action float at the bottom right of the pane, move nothing and go after five seconds or at the next press. The failure of a request without a card stays until the next press or message.
- The countdown stands only on the card or the group's frame.

### First step: share what still depends on the DOM
`model.ts` (`columns`, `itemsOf`, `laneOf`) and `moves.ts` (`planMove`) are free of the DOM. The rest is not shared yet, and a copy in the mod would drift. Move these into modules without DOM, with Orca's board on top of them and its tests green, in a commit of its own:
- `actions.ts`: pending starts, countdown, undo, start and merge. It takes `texts` and `transport` from `frame.ts` and `askStart` from `runs/compose-page.ts`; pass them in. In the mod the request goes through `pane.facade.request(name, input, cx)`, which asks for the skill consent.
- `page.ts`, `render`: errors and running merges on their cards, pending starts moved to In progress.
- `drag.ts`, `group`: which cards a drag takes along.
- `cards.ts`: `grouped`, the progress in `groupHead`, and the choice of signs and texts in `status`.

The mod loads them through a new `src/host/plugin-ui/native/board.ts`. The view lies in `src/host/herdr-app/mod/views/board.js` and its entry after `list` in `views.js`, page Work.

### Kit call for each response
Read in the types of app 0.1.21; `docs/herdr-facts.md` holds what is measured.

| Orca | herdr app |
| --- | --- |
| Native drag and drop | `on_mouse_down` on the card, `on_window_mouse_move` and `on_window_mouse_up`, hit test per column, as in `views/runs-compose-fields.js`. `on_drop` takes files only |
| Picture of the card at the pointer | An `absolute()` box over the view, straight, with the title and for several cards their number. Its position follows the pointer, divided by the zoom where it comes in window pixels |
| Pulsing frame | An `absolute()` empty box with the border and `.loop("opacity", …)` over the card, so that the text does not fade |
| Place that sticks to the top of the column | The kit has no sticky: draw it outside the scrolling area, so that it is in sight at every scroll position |
| Pipeline menu, filter menus | `Popup`, `choiceField` of `ui.js` |
| Title of two lines | No line clamp: a box two lines high that hides the overflow |
| Struck through, dashed, tooltip | `line_through`, `border_dashed`, `tooltip` |
| Message at the bottom right | An `absolute()` box in the pane, not the app's `notify` |

The frame of a waiting card takes `blocked`, the sign before any other reason `toneColor(t, "warning")`. The branch symbol is missing in `mod/icons`: add Lucide's `git-merge.svg`.

### Traps
- A press is not yet a drag: the drag begins once the pointer has moved more than 4 px, so a click still opens the details, and Ctrl or Shift click still selects. A press on the pipeline button or on Undo starts none.
- Escape, or a release outside the pane, ends the drag and changes nothing.
- During a drag a poll stores its answer but does not change the cards; the board redraws after the release.
- The pane switches views on Left and Right when the view leaves the key (`key` in `main.js`). The board takes Shift+Left and Shift+Right always, at the outer columns too.
- Space and Enter on a focused `Button` also click it (`docs/herdr-facts.md`, "Native forms"). Space selects and must not open the details; Enter opens them once.
- After a start, undo, merge or redraw the keyboard focus goes where Orca's `reveal` puts it; an element no longer drawn takes the keyboard with it.
- The countdown ticks once per second in `cx.timer`. It goes on in a hidden tab and in another view of the pane, and the run then starts.
- In a narrow pane a collapsed section takes a drop on its head.

### Floating card: when to leave it out
Each move redraws the window. Set the position at most every 40 ms. Measure first with 60 cards in an isolated app (`docs/herdr-facts.md`, "Motion, floating lists and hover"). When a redraw takes longer than 40 ms, leave the floating box out and keep the empty frame, the place and the lit column. Record the measurement and the outcome in `docs/herdr-facts.md` either way.

## Acceptance criteria
- [x] Work offers Board beside List in the herdr app, and Orca's board and the mod use the same modules for columns, moves, starts, merges and groups
  - evidence: test/herdr-app/pane.test.ts checks Work order and labels. native/board.ts imports the same model, moves, actions and presentation used by board/page.ts, cards.ts and drag.ts.
- [x] The board shows the same columns, cards, steps, groups, marks, filters and details as the built board in Orca, with every correction listed above, the immediate content on switching to it included
  - evidence: board-cards.js renders the shared cardStatus, grouped and progress with toolbar filters and requirements.open. main.js preloads Board. board-view.test.ts checks pipelines.list, selection, details and refresh. The isolated pane drew marks and a floating pipeline menu.
- [x] Dropping starts one card or a group as one run, asks a mixed group once for its pipeline, opens a talk for a `ready-for-human` card and merges a finished run, with the same refusals as in Orca
  - evidence: test/herdr-app/board-view.test.ts exercises mixed selection, talk and group merge. test/plugin-ui/board-moves.test.ts checks the shared refusals. An isolated mouse drop sent one runs.start after the countdown.
- [x] While dragging, the empty frame, the place or the reason, the lit column and the floating card appear as described; `docs/herdr-facts.md` records the measurement behind the floating card
  - evidence: docs/herdr-facts.md records 48 ms per redraw across 30 intervals for 60 cards, above 40 ms. board-cards.js draws source frames, highlighted target with a place or warning alone. The pointer copy is omitted by the measured rule.
- [x] A click, a Ctrl or Shift click, a press on a control in the card, Escape and a release outside the pane start nothing
  - evidence: board-view.test.ts covers four-pixel plain and modified clicks, Escape and release outside. In isolated herdr-app a pipeline press opened its popup without a card press. Both picker and Undo stop mouse-down propagation.
- [x] Undo within five seconds leaves no run; another tab or view lets the countdown go on; closing the tab drops the start and leaves the card in Open
  - evidence: board-view.test.ts covers undo at four seconds and one hidden start after five. BoardController binds each timer to the pane context and has no close flush. docs/herdr-facts.md documents timer lifetime. The isolated pane sent only the non-cancelled start.
- [x] Start, merge, selection, undo, pipeline and details work by keyboard, and Shift with Left or Right never switches the view
  - evidence: board-view.test.ts covers shifted arrows, Space, Enter, merge, pipeline and undo. board-controller.js consumes shifted horizontal arrows at the edges. board-cards.js uses tracked buttons for choices and undo, with Up, Down and Escape in popups.
- [x] Loading, empty, error and content are distinguishable, in English and German, and a 320 px wide pane shows collapsible sections that scroll vertically only
  - evidence: board.js distinguishes loading, empty, error and content using shared English and German texts. An isolated 320 px German pane rendered folded sections, popup, marks, mixed choice, undo and start without errors. board-cards.js uses a vertical scroller.
- [x] `possibilities.md` offers the board in the herdr app and names the difference on closing the tab; `mod.json` finds the pane by the word "board"; `docs/components.md` and `CHANGELOG.md` describe the view
  - evidence: skills/oxo-operator/possibilities.md describes both tab lifetimes. mod.json includes board in palette words. docs/components.md and CHANGELOG.md describe Work and Board.
- [x] `herdr-app check` passes on the mod, and `npm run verify` passes
  - evidence: herdr-app 0.1.21 check passed on the installed mod. npm run verify passed with 2146 tests in 155 files.
