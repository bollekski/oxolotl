# Run report of companion-view/030-companion-page-herdr

<!-- end-report:start -->
## End report

Button and page "Companion" in the herdr app

- Run: run_ecab658785c8
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] The head of the pane shows a button "Companion" on every page, reachable by mouse and by a key or the palette
  - evidence: shell.js paneHead draws the button in both layouts; test/herdr-app/pane.test.ts steps from pipelines to companion by key; mod.json lists the palette word; clicked at 1004 px and 320 px in an isolated herdr-app 0.1.21 with a stubbed facade
- [x] The page shows the same explanation, sessions and preselection as the page in Orca
  - evidence: views/companion.js uses watchableSessions, chosenSession and the texts of the Orca page; test/herdr-app/companion-view.test.ts checks choice and preselection; a single session was preselected, none of three, in an isolated herdr-app 0.1.21 with a stubbed facade
- [x] "Start companion" opens the companion beside the chosen session in the herdr app, or in a tab of its own with a note saying so
  - evidence: test/herdr-app/companion-view.test.ts checks companion.launch for the chosen terminal and both messages; in an isolated herdr-app 0.1.21 with a stubbed facade the keys sent the chosen session once and Enter elsewhere sent nothing; the split itself was measured in docs/herdr-facts.md, "Companion split", not started from this page
- [x] Loading, no running session, unreadable sessions and a failed start each show what happened and the next step
  - evidence: Seen at 320 px in an isolated herdr-app 0.1.21 with a stubbed facade: loading, no session with Start operator, read error with Read again, ended session in view after the start; test/herdr-app/companion-view.test.ts checks the launch errors
- [x] The page works in a pane 320 px wide, in German and English
  - evidence: Shots at 320 px in German (dark) and English (light) in an isolated herdr-app 0.1.21 with a stubbed facade: text wraps, long titles are cut, the page scrolls vertically only and follows highlight and outcome
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on the mod assembled by installMod after the review's fixes
- [x] `docs/live-check/companion-view-030-companion-page-herdr.md` holds the click steps for the user
  - evidence: docs/live-check/companion-view-030-companion-page-herdr.md holds the steps, updated to the keys after the review's fixes

### Worker points

- choice (build): Keep the labeled Companion button beside the location in the narrow head. — The tabs and existing actions keep their space at 320 px.
- choice (build): Refresh sessions every five seconds while the page is visible and on entry. — The native pane cannot receive the facade event stream and already uses this interval for forms.
- choice (build): Use Up and Down to select a session and Enter for the current action. — The pane already uses Left and Right for navigation.
- action (build): Install the current build in a herdr fixture and follow docs/live-check/companion-view-030-companion-page-herdr.md. — Confirm the native layout and real terminal placement in both languages and themes.
- choice (review): The review fixed its own findings and then recorded the item as verified — The task asked for both. The fixes were checked in an isolated herdr app and by every gate, but no second person reviewed them.
- choice (review): On the Companion page Up, Down and Tab now move a highlight, and Enter or Space works the highlighted row or button — Before, Enter on any focused button started a companion for the chosen session, which costs tokens and shares its transcript. Settings and Start already work with the same highlight.
- choice (review): The whole pane takes the keyboard back whenever its view changes — A view that held the focus took the keyboard with it, so Left and Right stopped working.
- action (review): Click through docs/live-check/companion-view-030-companion-page-herdr.md in the herdr app, after npm run build — The review used a stubbed server: a real companion start from this page, in a split or a tab, has not been clicked. Steps 2 to 4 start real agents and cost tokens.
- action (review): In the List of the herdr app pane, move with Down past the last visible row and see whether the list follows — The List nests its scroll area the way the Companion page did, where scrolling to the highlighted row had no effect. This was read in the code, not tried, and lies outside this item.

### Changed tests

- test/herdr-app/pane.test.ts: changed, 7 lines removed, 7 added

### Tasks

- task_5ba97cee8453 companion-view/030-companion-page-herdr build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 79419 tokens | Output: 10517 tokens | Cache read: 3069636 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 575527 ms | User messages: 0
- task_aa4818e67f33 companion-view/030-companion-page-herdr review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 68 tokens | Output: 29679 tokens | Cache read: 5562812 tokens | Cache write: 214862 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 722020 ms | User messages: 0
<!-- end-report:end -->
