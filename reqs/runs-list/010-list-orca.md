---
type: story
blocked_by: [companion-view]
disposition: ready-for-agent
review: required
built: e2c01be630b60b0211620908956df6a5fe1c5f3a
verified: 92f919213d16b85b6a04543401de92e841216f75 review
---
# Runs as cards in one list, with the run beside it, in Orca

## Goal
In Orca the user sees at a glance which runs are running and which have ended, and reads one without losing the list.

## Context
- Spec, decisions and deviations from the draft: feature `runs-list`.
- Design: `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scenes `runs`, `sort`, `limit`, `report`, `loading`, `empty`, `error`.
- Today: `src/host/plugin-ui/runs/` with `page.ts` (list, polling, selection), `detail.ts` (the run), `model.ts` (states) and `css.ts`. The requests `runs.list`, `runs.now`, `runs.points`, `runs.actions` and `runs.merge` already answer everything the page needs.
- Proposal: a run that is stopped, or whose state is unknown or unreadable, stands in the lower group and names its state.
- Size: one page over existing requests, with its model, styles, texts and tests, which fits a session.

## Acceptance criteria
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
