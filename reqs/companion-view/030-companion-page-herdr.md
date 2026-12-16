---
type: story
blocked_by: [companion-view/020-companion-page-orca]
disposition: ready-for-agent
review: required
built: 8b1bd91b6139889bf91980d9030029319c7fe865
verified: 16dab530f573420041df0886fd0961ac7b2158e9 review
---
# Button and page "Companion" in the herdr app

## Goal
In the herdr app the user finds and starts the companion the same way as in Orca.

## Context
- Spec, decisions and deviations from the draft: feature `companion-view`.
- Design: the HTML page built by `companion-view/020-companion-page-orca`, and `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with its files from `docs/designs/app-shell/workspace/`; scenes `operator`, `companionError`, `noSession`.
- The head is `paneHead` in `src/host/herdr-app/mod/shell.js`; the views lie in `src/host/herdr-app/mod/views/`. The mod sends the same facade requests as the HTML page (`.claude/rules/ui-herdr-app.md`).
- Size: one native view and one head control over finished requests and texts, which fits a session.

## Acceptance criteria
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
