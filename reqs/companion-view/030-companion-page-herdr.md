---
type: story
blocked_by: [companion-view/020-companion-page-orca]
disposition: ready-for-agent
review: required
built: 8b1bd91b6139889bf91980d9030029319c7fe865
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
  - evidence: shell.js paneHead uses a Companion control in both layouts. pane.test.ts covers navigation via stepped and both labels.
- [x] The page shows the same explanation, sessions and preselection as the page in Orca
  - evidence: Native CompanionPage uses the Orca watchableSessions and chosenSession functions and companion texts. companion-view.test.ts checks refresh and preselection.
- [x] "Start companion" opens the companion beside the chosen session in the herdr app, or in a tab of its own with a note saying so
  - evidence: companion-view.test.ts checks companion.launch for the chosen terminal and both placement messages. runner.herdr launches beside it or in a separate tab.
- [x] Loading, no running session, unreadable sessions and a failed start each show what happened and the next step
  - evidence: views/companion.js shows loading, operator launch, read retry and start faults. companion-view.test.ts covers read and launch errors and an ended session.
- [x] The page works in a pane 320 px wide, in German and English
  - evidence: shell.js splits the head, views/companion.js uses a flexible vertical column and shared de/en texts. Manual checks in docs/live-check/companion-view-030-companion-page-herdr.md.
- [x] `herdr-app check` passes on the mod
  - evidence: herdr-app check passed on the assembled mod with the final build/herdr-mod bridge.
- [x] `docs/live-check/companion-view-030-companion-page-herdr.md` holds the click steps for the user
  - evidence: docs/live-check/companion-view-030-companion-page-herdr.md covers the fixture, mouse, keys, states, languages, widths and themes.
