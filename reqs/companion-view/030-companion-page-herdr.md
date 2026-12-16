---
type: story
blocked_by: [companion-view/020-companion-page-orca]
disposition: ready-for-agent
review: required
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
- [ ] The head of the pane shows a button "Companion" on every page, reachable by mouse and by a key or the palette
- [ ] The page shows the same explanation, sessions and preselection as the page in Orca
- [ ] "Start companion" opens the companion beside the chosen session in the herdr app, or in a tab of its own with a note saying so
- [ ] Loading, no running session, unreadable sessions and a failed start each show what happened and the next step
- [ ] The page works in a pane 320 px wide, in German and English
- [ ] `herdr-app check` passes on the mod
- [ ] `docs/live-check/companion-view-030-companion-page-herdr.md` holds the click steps for the user
