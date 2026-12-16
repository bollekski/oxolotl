---
type: story
blocked_by: [runs-list/010-list-orca]
disposition: ready-for-agent
review: required
built: 0f9f93974f0eb01cf96d7f629235dcac76f17352
verified: 9529074c1242e42df139554b7b895bd9c66592ca review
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
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): the page replaces the list, offer beside selection at 1280 px and above it at 320 px, Esc returns to the list; test/plugin-ui/runs-page.test.ts "returns to the list"
- [x] Offer with search and reading an entry, order, steps per item, pipeline, worktree, parallel, agent, model and effort per step, limit and preconditions work as before
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): offer, reading an entry, steps per item, limit, worktree, parallel and preconditions work, the fields for model and effort per step are reachable; test/plugin-ui/compose-model.test.ts covers search, pipeline, setups and the request
- [x] The selection is reordered by dragging and with the arrow keys, as before; no buttons for moving appear
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): dragging a grip and ArrowUp/ArrowDown reorder the selection and keep the focus; a row holds only grip, step chips and remove
- [x] The preview names each run that will start, with its items in order and its branch or this checkout, and follows every change of selection, order, limit, worktree and parallel
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): the preview followed selection, order, limit, worktree and parallel with items in order and run/<item> or "This checkout · main"; test/plugin-ui/compose-preview-model.test.ts
- [x] The runs that start are exactly those of the preview, covered by a test with parallel runs and items that wait for each other
  - evidence: test/plugin-worker/runs.test.ts "names the runs that start" compares runs.preview with the plans of runs.start for parallel, waiting items, limit and checkout; both split through runsOfItems in src/logic/pipeline/start.ts; test/logic/runner-orca.test.ts checks the branch name
- [x] Unmet preconditions stand at the preview with their cause and next step and lock the start; items that get no review are named there without locking it
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): a blocked item stands in the preview with cause and next step and locks the start; "Without review" names the todo and the start stays open; test/plugin-ui/compose-preview-model.test.ts
- [x] After the start the page shows the run that started; a failed start names its cause and keeps the selection
  - evidence: test/plugin-ui/runs-page.test.ts "holds the page while the start is out, then shows the run that started" and "keeps the selection after a failed start and names the cause"; Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark) with a stubbed runs.start: the alert names the cause, four items stay
- [x] An unfinished composition survives leaving the page and reopening the editor, as before
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): the selection was the same after Esc and reopening and after a reload; test/plugin-ui/runs-page.test.ts "opens the unfinished run again with the runs it starts"
- [x] The page works with the keyboard and at 320 px width, in German and English
  - evidence: Review in Chromium (oxo ui on a fixture copy, EN 1280 light and DE 320 dark): Tab reaches everything from the search to the start in visual order with a visible focus ring, Enter starts, no horizontal overflow at 320 px
- [x] `docs/live-check/runs-list-030-compose-orca.md` holds the click steps for the user
  - evidence: docs/live-check/runs-list-030-compose-orca.md, ten steps each in English and German
