---
type: story
blocked_by: [runs-list/010-list-orca]
disposition: ready-for-agent
review: required
---
# Composing a run shows which runs will start, in Orca

## Goal
Before starting, the user sees which runs their selection produces, on which branch and in which order.

## Context
- Spec, decisions and deviations from the draft: feature `runs-list`.
- Design: `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scene `start`.
- Today: the dialog of `src/host/plugin-ui/runs/compose-dialog.ts` with `compose-model.ts`, `compose-offer.ts`, `compose-picks.ts` and `compose-read.ts`. Dragging and the arrow keys already reorder the selection (`compose-picks.ts`). Requests: `runs.offer`, `runs.check`, `runs.read`, `runs.start`.
- The grouping of items into parallel runs is decided where `runs.start` plans them (`src/logic/pipeline/groups.ts`). The preview takes it from there, so it cannot differ from what starts.
- The dialog "Start" on a single item (`src/host/plugin-ui/start/`) stays as it is.
- Size: today's dialog moved into the page plus one preview, with model, texts and tests, which fits a session.

## Acceptance criteria
- [ ] "Compose run" opens the composition as a page inside Runs, with offer and selection side by side, one above the other in a narrow pane; leaving it returns to the list
- [ ] Offer with search and reading an entry, order, steps per item, pipeline, worktree, parallel, agent, model and effort per step, limit and preconditions work as before
- [ ] The selection is reordered by dragging and with the arrow keys, as before; no buttons for moving appear
- [ ] The preview names each run that will start, with its items in order and its branch or this checkout, and follows every change of selection, order, limit, worktree and parallel
- [ ] The runs that start are exactly those of the preview, covered by a test with parallel runs and items that wait for each other
- [ ] Unmet preconditions stand at the preview with their cause and next step and lock the start; items that get no review are named there without locking it
- [ ] After the start the page shows the run that started; a failed start names its cause and keeps the selection
- [ ] An unfinished composition survives leaving the page and reopening the editor, as before
- [ ] The page works with the keyboard and at 320 px width, in German and English
- [ ] `docs/live-check/runs-list-030-compose-orca.md` holds the click steps for the user
