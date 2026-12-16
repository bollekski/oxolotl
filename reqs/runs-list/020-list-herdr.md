---
type: story
blocked_by: [runs-list/010-list-orca]
disposition: ready-for-agent
review: required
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
- [ ] The view shows the same groups, cards, order and states as the page in Orca
- [ ] From 1040 px of width a chosen run opens beside the list; below, it takes the place of the list and a way back returns to it
- [ ] The run shows everything it showed before, "Show terminal", "Merge", points, hook actions and notices included
- [ ] Every action works by mouse and by a key or the palette
- [ ] Loading, no run yet, a failed read and content are told apart as in Orca
- [ ] The view works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/runs-list-020-list-herdr.md` holds the click steps for the user
