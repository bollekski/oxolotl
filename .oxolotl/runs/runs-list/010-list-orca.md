# Run report of runs-list/010-list-orca

<!-- end-report:start -->
## End report

Runs as cards in one list, with the run beside it, in Orca

- Run: run_3ce5499b3eb1
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The page shows one card per run in two groups with their counts, running runs above finished ones, newest first in each group
  - evidence: `test/plugin-ui/runs-model.test.ts` "the groups of the list", `test/plugin-ui/runs-page.test.ts` "moves a run that ends to the lower group" (heads, counts and order); review in Chromium with stubbed run requests, English and German: "In progress 1" above "Finished 9", newest first
- [x] A card names the run, its state and its start; a running run also shows its current task and how many of its tasks are done
  - evidence: `src/host/plugin-ui/runs/list.ts` runCard; `test/plugin-ui/runs-model.test.ts` "names as current task"; `test/plugin-ui/runs-page.test.ts` checks "older · verify · 1 of 3 done"; review in Chromium with stubbed run requests, English and German: card "running, start, current task, 1 of 3 done"
- [x] A run that ends while the page is open moves to the lower group without a reload
  - evidence: `test/plugin-ui/runs-page.test.ts` "moves a run that ends to the lower group without reading the list again", in English and German; review in Chromium with stubbed run requests, English and German: the run moved from 1/9 to 0/10 with only runs.now requests
- [x] From 800 px of width a chosen run opens beside the list and its card is marked; closing it leaves the list alone
  - evidence: `src/host/plugin-ui/runs/css.ts` PAGE; `test/plugin-ui/runs-page.test.ts` "opens a run with the focus on its title and returns to its card"; page with stubbed requests in Chromium at 1280 and 800 px: list 364 px beside run 436 px, card marked, list alone after closing; review in Chromium with stubbed run requests, English and German: 1280 and 800 px, list beside run (582/698, 364/436 px), card marked, Esc leaves the list alone
- [x] Below 800 px the run takes the place of the list, and a way back returns to the list with the focus on that run's card
  - evidence: `src/host/plugin-ui/runs/css.ts` PAGE (max-width 799px); `test/plugin-ui/runs-page.test.ts` "returns to its card by the way back in its place"; page with stubbed requests in Chromium at 799 and 320 px: list hidden, focus back on the card; review in Chromium with stubbed run requests, English and German: 799 and 320 px, list hidden, Esc returns with the focus on the card
- [x] The run shows its tasks with their states, its facts, "Show terminal", "Merge", the points of the workers, the hook actions and its notices, each under the same conditions as before
  - evidence: `src/host/plugin-ui/runs/detail.ts` runPane; `mergeOf` and the terminal condition in `model.ts` are unchanged; `test/plugin-ui/runs-model.test.ts` "Merge", `test/plugin-ui/runs-page.test.ts` points, action outcomes and terminal button
- [x] The page shows no question, no proposal of the coach and no earlier answers
  - evidence: `src/host/plugin-ui/runs/page.ts`, `list.ts` and `detail.ts` render none of them and send no request for them
- [x] Loading, no run yet, a failed read and content are told apart; the empty page offers to compose a run, the error names cause and next step
  - evidence: `test/plugin-ui/runs-page.test.ts` "offers to compose a run while none exists, and to read again after a failure"; fixtures for each state in `docs/live-check/runs-list-010-list-orca.md`
- [x] The page works with the keyboard and at 320 px width, in German and English
  - evidence: Page with stubbed requests in Chromium: Tab, Enter and Esc at 1280, 800, 799 and 320 px, no horizontal overflow, no button under 24 px, English and German; `npm run verify` checks the keys of `texts/de.ts`; review in Chromium with stubbed run requests, English and German: Tab, Enter and Esc at 1280, 800, 799 and 320 px, no horizontal overflow, no button under 24 px
- [x] `docs/live-check/runs-list-010-list-orca.md` holds the click steps for the user
  - evidence: `docs/live-check/runs-list-010-list-orca.md`

### Worker points

- choice (claude-build): Runs opens with the list alone until the user opens a run; the newest run no longer opens by itself — Closing a run must leave the list alone. The run that was open last still opens again.
- choice (claude-build): Opening a run moves the focus to its title, and Esc closes the run — The draft does the same; it lets keyboard and screen reader users read the run and return to its card.
- choice (claude-build): The groups are called In progress and Finished (In Arbeit, Abgeschlossen); stopped, unknown and unreadable runs, and runs whose status is still being read, stand under Finished — The names come from the draft. A run counts as running only once the runner said so.
- choice (claude-build): A merged run stands under Finished even while its coordinator's terminal is still open, and its sign no longer pulses; the sign changes in the herdr app too — Its card says merged, so it has ended. Both hosts share the model.
- choice (claude-build): The run shows tasks first, then worker points, hook actions and the facts at the end — The draft puts tasks first and facts last.
- choice (claude-build): docs/live-check/runs-list-010-list-orca.md was committed with git add -f — The local .git/info/exclude lists docs/live-check/, but the criterion asks for the file and earlier live-check files are committed.
- action (claude-build): After the merge, run npm run deploy in the main checkout and follow docs/live-check/runs-list-010-list-orca.md — The page was checked in Chromium with stubbed requests, not inside Orca; the deploy takes the code of the main checkout.
- action (claude-build): Take a new docs/media/runs.png — The picture still shows the former plain list.
- action (review): After the merge, run npm run deploy in the main checkout and follow docs/live-check/runs-list-010-list-orca.md — The review used stubbed run data in a browser; only you can accept the page inside Orca, with real runs and both themes.

### Changed tests

- test/plugin-ui/runs-model.test.ts: changed, 0 lines removed, 68 added
- test/plugin-ui/runs-page.test.ts: changed, 2 lines removed, 183 added

### Tasks

- task_dcebe7705f62 runs-list/010-list-orca claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 50 tokens | Output: 40191 tokens | Cache read: 3484093 tokens | Cache write: 218847 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 582904 ms | User messages: 0
- task_d0b26a0400a4 runs-list/010-list-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 38 tokens | Output: 13756 tokens | Cache read: 1973155 tokens | Cache write: 158735 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 308586 ms | User messages: 0
<!-- end-report:end -->
