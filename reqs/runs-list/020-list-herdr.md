---
type: story
blocked_by: [runs-list/010-list-orca]
disposition: ready-for-agent
review: required
built: f5a5ffbb96d86db5467d114e18d1bbd0ec42d38b
verified: 1cb009fcec35dd815090ea3bbd747953663630d1 review
---
# Runs as cards in one list, with the run beside it, in the herdr app

## Goal
In the herdr app the user reads the runs the same way as in Orca.

## Context
- Spec, decisions and deviations from the draft: feature `runs-list`.
- Design: the HTML page built by `runs-list/010-list-orca`, and `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scenes `runs`, `sort`, `limit`, `report`, `loading`, `empty`, `error`.
- Today: `src/host/herdr-app/mod/views/runs.js`, which takes its data and decisions from the HTML page's model through `src/host/herdr-app/mod/bridge/runs.js`.
- The draft puts list and run side by side from 1040 px in the herdr app, where Orca does from 800 px.
- Size: one native view over a finished model and texts, which fits a session.

## Acceptance criteria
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
