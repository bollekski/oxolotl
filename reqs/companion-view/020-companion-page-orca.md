---
type: story
blocked_by: [companion-view/010-start-beside-session]
disposition: ready-for-agent
review: required
---
# Button and page "Companion" in Orca

## Goal
In Orca the user finds the companion on every page of the oxolotl window and starts it for a running session in two clicks.

## Context
- Spec, decisions and deviations from the draft: feature `companion-view`.
- Design: `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scenes `operator`, `companionError`, `noSession`.
- The head is `src/host/plugin-ui/editor-head.ts`. `work.live` of `src/host/ui-facade.contract` already answers the agents of the workspace with terminal, title, agent and state.
- The start beside a session comes from `companion-view/010-start-beside-session`.
- Size: one page, one head control, one facade request and texts in two languages, which fits a session.

## Acceptance criteria
- [ ] The head shows a button "Companion" beside the operator button on every page; the operator button works as before
- [ ] The button opens a page that says what the companion does, that it reads the session's transcript and the project records, and that it costs about as much as the operator
- [ ] The page lists the running agent sessions of the workspace that have a terminal, each with its title and agent; a single one is preselected
- [ ] "Start companion" starts the companion beside the chosen session, on the same agent, and the page shows the start until it is done or failed
- [ ] When the companion opened in a tab of its own instead, the page says so
- [ ] Without a running session the page says why the list is empty and offers to start the operator
- [ ] When the sessions cannot be read or the start fails, the page names the cause and the next step and keeps the choice
- [ ] The browser served by `oxo ui` shows no button "Companion"
- [ ] The page works with the keyboard and at 320 px width, in German and English
- [ ] `docs/live-check/companion-view-020-companion-page-orca.md` holds the click steps for the user
