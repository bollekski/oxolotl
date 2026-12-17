# Run report of board/060-board-orca

<!-- end-report:start -->
## End report

The board shows the work by its state, in Orca

- Run: run_7b2c4d197eeb
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (build): Keep pending and unmet reviews in progress without a run, and return unfinished work to Open after a stopped run. — Confirmed by the user. An unmet review and an interrupted run call for different actions.
- choice (build): Open the same file or issue as the list on click or Enter. — The user chose the list action from criterion 8 over the separate detail pane in the draft.
- choice (build): Use the latest indexed run per item across the full index. — An unmerged run can outlast the ten newest entries on the Runs page.
- choice (build): Order Done by the todo completion or verdict/build commit time, then use run start when no delivery timestamp exists. — The work store does not record an exact delivery time for every item. Entries with no date follow in store order.
- action (build): Open Work → Board in Orca and check the wide and narrow layouts. — The plugin is deployed. The project reserves visual acceptance for the user. Automated checks exercised the state transitions and controls.
- choice (review): Fixed the review findings in the verify step and recorded verified — The task asked to fix the findings and finish the item; no finding is left, so no findings file was written
- choice (review): A run whose verdicts cannot be read marks only its own cards; a missing dispatch start shows as unknown duration — Before, one such run made the whole board unreadable
- action (review): Run npm run deploy in the main checkout, then look at Work > Board in Orca — The review fixes are committed but not in deploy/, because the deployment was denied in this session; Orca still shows the board without them, and you accept the UI by hand

### Changed tests

- test/herdr-app/host.test.ts: changed, 0 lines removed, 1 added
- test/herdr-app/pane.test.ts: changed, 2 lines removed, 5 added
- test/logic/runner-orca.test.ts: changed, 0 lines removed, 4 added
- test/plugin-ui/editor-head.test.ts: changed, 0 lines removed, 6 added
- test/plugin-worker/editor-state.test.ts: changed, 1 lines removed, 1 added
- test/plugin-worker/requirements.test.ts: changed, 0 lines removed, 18 added
- test/plugin-worker/run.test.ts: changed, 0 lines removed, 1 added
- test/plugin-worker/runs.test.ts: changed, 0 lines removed, 39 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_ab36f13a1e4f board/060-board-orca build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 188707 tokens | Output: 32773 tokens | Cache read: 12384139 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 3953167 ms | User messages: 4
- task_4492567515f6 board/060-board-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 38 tokens | Output: 19761 tokens | Cache read: 2253471 tokens | Cache write: 174284 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 537440 ms | User messages: 0
<!-- end-report:end -->
