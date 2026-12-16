---
type: story
blocked_by: [companion-view/010-start-beside-session]
disposition: ready-for-agent
review: required
built: d210b12101b61e377f3dd86f681e330fe4fce425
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
- [x] The head shows a button "Companion" beside the operator button on every page; the operator button works as before
  - evidence: test/plugin-ui/editor-head.test.ts: the button beside the operator opens the page in en and de, and the operator test still passes; the head is shared by all pages
- [x] The button opens a page that says what the companion does, that it reads the session's transcript and the project records, and that it costs about as much as the operator
  - evidence: test/plugin-ui/companion-page.test.ts: explains the companion in en and de (transcript, project records, cost of the operator)
- [x] The page lists the running agent sessions of the workspace that have a terminal, each with its title and agent; a single one is preselected
  - evidence: test/plugin-ui/companion-page.test.ts: lists sessions with title and agent, leaves out one without a terminal, preselects the only one and none of several
- [x] "Start companion" starts the companion beside the chosen session, on the same agent, and the page shows the start until it is done or failed
  - evidence: test/plugin-ui/companion-page.test.ts: one request for the chosen session, with the starting state until the answer; test/plugin-worker/companion.test.ts: agent null, so the runner takes the session's agent (test/cli/companion.test.ts)
- [x] When the companion opened in a tab of its own instead, the page says so
  - evidence: test/plugin-ui/companion-page.test.ts: says that the companion opened in a tab of its own; test/plugin-worker/companion.test.ts answers beside: false
- [x] Without a running session the page says why the list is empty and offers to start the operator
  - evidence: test/plugin-ui/companion-page.test.ts: says why no session is listed and starts the operator
- [x] When the sessions cannot be read or the start fails, the page names the cause and the next step and keeps the choice
  - evidence: test/plugin-ui/companion-page.test.ts: refusal, ended session, broken request and unreadable sessions name cause and next step and keep the choice
- [x] The browser served by `oxo ui` shows no button "Companion"
  - evidence: test/plugin-ui/editor-head.test.ts: offers no companion in a browser, whose stored companion page opens on the map
- [x] The page works with the keyboard and at 320 px width, in German and English
  - evidence: Built editor in headless Chromium against a fake Orca frame: all states at 320 px in en and de without horizontal overflow; real Tab, arrow and Space keys reach, choose and start with focus kept. Not clicked in Orca itself
- [x] `docs/live-check/companion-view-020-companion-page-orca.md` holds the click steps for the user
  - evidence: docs/live-check/companion-view-020-companion-page-orca.md, en and de
