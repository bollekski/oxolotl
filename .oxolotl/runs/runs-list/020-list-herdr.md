# Run report of runs-list/020-list-herdr

<!-- end-report:start -->
## End report

Runs as cards in one list, with the run beside it, in the herdr app

- Run: run_0e8c04d529d7
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The view shows the same groups, cards, order and states as the page in Orca
  - evidence: `src/host/herdr-app/mod/views/runs-list.js` draws `runGroups` and `pageView` of the Orca page's model; herdr-app 0.1.21 under Xvfb with stubbed run requests: both groups with counts, running, finished, merged, stopped, unknown and unreadable cards, a run that ended moved to Finished; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: both groups with counts, running, finished, merged, stopped, unknown and unreadable cards; a run that ended moved from 2/7 to 1/8 without a reload
- [x] From 1040 px of width a chosen run opens beside the list; below, it takes the place of the list and a way back returns to it
  - evidence: `frame.runBeside` in `src/host/herdr-app/mod/ui.js`, `fit` and `page` in `views/runs.js`; herdr-app 0.1.21 under Xvfb with stubbed run requests: beside the list at about 1043 px, in its place at about 1029 and 315 px, "All runs" and Esc return to the card; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: beside the list at about 1041 px, in its place at about 1035 and 290 px, Esc returns to the focused card
- [x] The run shows everything it showed before, "Show terminal", "Merge", points, hook actions and notices included
  - evidence: `src/host/herdr-app/mod/views/runs-detail.js`; `test/herdr-app/runs-view.test.ts` "the open run"; herdr-app 0.1.21 under Xvfb with stubbed run requests: tasks, points, failed and succeeded hook actions, facts, close-terminal notice, "Show terminal" with its failure, "Merge" with "Merging …" and its success; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: tasks, points, failed and succeeded hook actions, facts, close-terminal notice, "Show terminal" with its failure, "Merge" with "Merging …" and its success
- [x] Every action works by mouse and by a key or the palette
  - evidence: `key` in `src/host/herdr-app/mod/views/runs.js`; `test/herdr-app/runs-view.test.ts` "scrolling the open run by keyboard"; herdr-app 0.1.21 under Xvfb with stubbed run requests: card, close, "Merge", "Show terminal", "Read again" and "Compose run" worked by Tab, arrows, Enter and Esc, a card by mouse; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: cards by arrows, Enter and mouse, "Merge" by Tab and Enter, "Show terminal" by mouse, Home, End and Esc in the run; after a failed read with a run open Esc no longer takes the keyboard away
- [x] Loading, no run yet, a failed read and content are told apart as in Orca
  - evidence: `state` in `src/host/herdr-app/mod/views/runs.js`; herdr-app 0.1.21 under Xvfb with stubbed run requests: loading, empty, failed read and content each seen; empty also with the real `oxo ui` on a copy of `test/fixtures/run`; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: loading, empty, failed read and content each seen, and the open run returns after a failed read
- [x] The view works in a pane 320 px wide, in German and English
  - evidence: herdr-app 0.1.21 under Xvfb with stubbed run requests: list, open run, error and empty in German at about 315 px in the light theme without horizontal scrolling; English at full width in the dark theme, and empty and composition narrow; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: German in the light theme at about 290 px (list, open run) and 320 px (empty) without horizontal scrolling; English in the dark theme at full width
- [x] `herdr-app check` passes on the mod
  - evidence: `herdr-app check` (0.1.21) printed "check passed" for the mod of this commit with its bridge; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: herdr-app check printed "check passed" for the mod with the fix of the review
- [x] `docs/live-check/runs-list-020-list-herdr.md` holds the click steps for the user
  - evidence: `docs/live-check/runs-list-020-list-herdr.md`; review with herdr-app 0.1.21 under Xvfb and stubbed run requests: the steps match what the app showed

### Worker points

- choice (claude-build): Runs opens with the list alone; the newest run no longer opens by itself, and a run opened before is not remembered after the pane closes — Closing a run must leave the list alone, as in Orca. The mod stores no view state, so only an open pane keeps the run.
- choice (claude-build): In the list Up and Down move between cards and Enter opens one; in an open run Up, Down, Page Up, Page Down, Home and End scroll it, and Esc closes it — The app scrolls no area by keyboard itself, so long points and hook actions were out of reach without a mouse.
- choice (claude-build): The run now shows worker points and hook actions in the herdr app too, which the view lacked before — The criterion names them, and the page in Orca shows them.
- choice (claude-build): At narrow widths a task shortens the middle of its ID; resting on it shows the whole ID and title — The end names the step, which the earlier cut at the end hid at 320 px.
- choice (claude-build): The sign of a running run does not pulse as in Orca — The state sign of every native view stands still; the word "running" and the progress bar carry the state.
- choice (claude-build): docs/live-check/runs-list-020-list-herdr.md was committed with git add -f — The local .git/info/exclude lists docs/live-check/, but the criterion asks for the file.
- action (claude-build): After the merge, run npm run build and then oxo init in a terminal of the herdr app, and follow docs/live-check/runs-list-020-list-herdr.md — The view was checked in an isolated herdr app with stubbed runs; only you can accept it with real runs, both themes and both languages.
- choice (review): Esc does nothing while the list is unreadable and a run was open; the run shows again once the list can be read — The page in Orca behaves the same. Before, Esc focused a card that was not drawn and the view heard no key until a click.
- choice (review): A started run no longer takes the keyboard when the user has gone on to another view or composition meanwhile — It would focus an element that is not drawn. Found by reading the code; this path was not replayed in the app.
- action (review): After the merge, build and install the mod and follow docs/live-check/runs-list-020-list-herdr.md — The review used the herdr app with stubbed run data; only you can accept the view with real runs, a real merge and a real coordinator terminal.

### Changed tests

- test/herdr-app/runs-view.test.ts: changed, 1 lines removed, 70 added
- test/plugin-ui/runs-model.test.ts: changed, 11 lines removed, 0 added

### Tasks

- task_c6a5ae6ef663 runs-list/020-list-herdr claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 86 tokens | Output: 58765 tokens | Cache read: 8581792 tokens | Cache write: 294402 tokens | Cost: 5.3170442 USD | Duration: 884624 ms | User messages: 0
- task_72ced60d91b1 runs-list/020-list-herdr review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 52 tokens | Output: 15954 tokens | Cache read: 3114777 tokens | Cache write: 181395 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 443701 ms | User messages: 0
<!-- end-report:end -->
