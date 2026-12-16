# Run report of runs-list/030-compose-orca

<!-- end-report:start -->
## End report

Composing a run shows which runs will start, in Orca

- Run: run_0e8c04d529d7
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (claude-build): "All runs" and Esc return to the list and keep the unfinished selection; "Cancel" discards it. After reopening the editor the page shows only if it was open last. — The story asks that a composition survives leaving the page, and the page still needs a way to drop it.
- choice (claude-build): "Compose run" from a card on the map or in the list adds its items to an unfinished selection; an unchanged opening selection is replaced. — Nothing the user chose gets lost, and the last start does not mix into a new selection.
- choice (claude-build): The preview has a request of its own, runs.preview, instead of more fields in runs.check. — The Start dialog and the herdr app also use runs.check and need no preview there.
- choice (claude-build): Only the offer and the read text scroll by themselves; the rest scrolls with the page. — Preview and start stay close to the selection in a long offer.
- choice (claude-build): The open page reads offer and preview again when the work store changes. — The preview would otherwise show runs that can no longer start this way.
- action (claude-build): After the merge, run npm run deploy in the main checkout and go through docs/live-check/runs-list-030-compose-orca.md. — The main checkout does not hold this branch, so Orca does not show the page yet. A real start in Orca is unchecked: the browser check answered runs.start with a stub.
- choice (review): Fixed the review's small findings myself and recorded verified instead of changes — They were six stale comments and wraps and one duplicate style rule, without a change in behavior; npm run verify passes after them
- action (review): After the merge, run npm run deploy in the main checkout and follow docs/live-check/runs-list-030-compose-orca.md — The page was checked in Chromium through oxo ui, not inside Orca, and the start was stubbed there; step 8 starts a real run

### Changed tests

- test/logic/runner-orca.test.ts: changed, 0 lines removed, 1 added
- test/plugin-ui/compose-model.test.ts: changed, 0 lines removed, 33 added
- test/plugin-ui/runs-page.test.ts: changed, 8 lines removed, 168 added
- test/plugin-worker/editor-state.test.ts: changed, 2 lines removed, 20 added
- test/plugin-worker/run.test.ts: changed, 0 lines removed, 1 added
- test/plugin-worker/runs.test.ts: changed, 1 lines removed, 62 added

### Tasks

- task_0d65ec3c9d3c runs-list/030-compose-orca claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 60 tokens | Output: 61021 tokens | Cache read: 6130018 tokens | Cache write: 322725 tokens | Cost: 5.4287391 USD | Duration: 1221958 ms | User messages: 1
- task_aea13bd0ec6d runs-list/030-compose-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 48 tokens | Output: 21624 tokens | Cache read: 2641383 tokens | Cache write: 188713 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 559545 ms | User messages: 0
<!-- end-report:end -->
