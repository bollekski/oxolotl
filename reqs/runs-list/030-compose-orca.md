---
type: story
blocked_by: [runs-list/010-list-orca]
disposition: ready-for-agent
review: required
built: 0f9f93974f0eb01cf96d7f629235dcac76f17352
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
- [x] "Compose run" opens the composition as a page inside Runs, with offer and selection side by side, one above the other in a narrow pane; leaving it returns to the list
  - evidence: Chromium check of oxo ui on a copy of test/fixtures/run, light and dark: the page opens in place of the list with the focus in the search, offer beside selection at 1280 px, stacked at 320 px, Esc returns to the list; test/plugin-ui/runs-page.test.ts "returns to the list" covers the button "All runs" and Cancel
- [x] Offer with search and reading an entry, order, steps per item, pipeline, worktree, parallel, agent, model and effort per step, limit and preconditions work as before
  - evidence: Chromium check of oxo ui on a copy of test/fixtures/run, light and dark: search focus, reading an entry, steps off, limit, worktree, parallel and conditions work; test/plugin-ui/compose-model.test.ts covers offer, search, steps, setups and limit
- [x] The selection is reordered by dragging and with the arrow keys, as before; no buttons for moving appear
  - evidence: Chromium check of oxo ui on a copy of test/fixtures/run, light and dark: dragging a row and ArrowUp/ArrowDown on its grip reorder the selection and keep the focus; rows hold grip, step chips and remove only
- [x] The preview names each run that will start, with its items in order and its branch or this checkout, and follows every change of selection, order, limit, worktree and parallel
  - evidence: test/plugin-ui/compose-preview-model.test.ts; Chromium check of oxo ui on a copy of test/fixtures/run, light and dark: the preview followed selection, order, limit, worktree and parallel
- [x] The runs that start are exactly those of the preview, covered by a test with parallel runs and items that wait for each other
  - evidence: test/plugin-worker/runs.test.ts "names the runs that start" compares runs.preview and the plans of runs.start with parallel runs, waiting items, a limit and this checkout; test/logic/runner-orca.test.ts checks that runBranch names the branch create makes
- [x] Unmet preconditions stand at the preview with their cause and next step and lock the start; items that get no review are named there without locking it
  - evidence: Chromium check of oxo ui on a copy of test/fixtures/run, light and dark: a blocked item stands in "This starts" with cause and next step and locks the start, "Without review" names the todo and leaves the start open; test/plugin-ui/compose-preview-model.test.ts
- [x] After the start the page shows the run that started; a failed start names its cause and keeps the selection
  - evidence: test/plugin-ui/runs-page.test.ts "holds the page while the start is out, then shows the run that started" and "keeps the selection after a failed start and names the cause"; same in Chromium with a stubbed runs.start
- [x] An unfinished composition survives leaving the page and reopening the editor, as before
  - evidence: test/plugin-ui/runs-page.test.ts "opens the unfinished run again with the runs it starts" and "the way back keeps the selection"; in Chromium the selection survived leaving and a reload
- [x] The page works with the keyboard and at 320 px width, in German and English
  - evidence: Chromium at 320 px in German: no horizontal overflow, no button under 24 px, Tab order from search to start, start with Enter; the same flow in English at 1280 px
- [x] `docs/live-check/runs-list-030-compose-orca.md` holds the click steps for the user
  - evidence: docs/live-check/runs-list-030-compose-orca.md, English and German
