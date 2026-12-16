---
type: story
blocked_by: [companion-view/010-start-beside-session]
disposition: ready-for-agent
review: required
built: d210b12101b61e377f3dd86f681e330fe4fce425
verified: ae25862f616529a31512835ca613b7a68fd1c942 review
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
  - evidence: test/plugin-ui/editor-head.test.ts: button right of the operator button opens the page in en and de, operator test unchanged; src/host/plugin-ui/views.ts mounts the one head above all pages
- [x] The button opens a page that says what the companion does, that it reads the session's transcript and the project records, and that it costs about as much as the operator
  - evidence: test/plugin-ui/companion-page.test.ts checks transcript, project records and cost in en and de; seen in the built editor in headless Chromium
- [x] The page lists the running agent sessions of the workspace that have a terminal, each with its title and agent; a single one is preselected
  - evidence: test/plugin-ui/companion-page.test.ts: title and agent per session, none without a terminal, the only one preselected, none of several
- [x] "Start companion" starts the companion beside the chosen session, on the same agent, and the page shows the start until it is done or failed
  - evidence: test/plugin-ui/companion-page.test.ts: one request for the chosen session, starting state until the answer; test/plugin-worker/companion.test.ts passes agent null, which src/logic/runner.orca/index.ts resolves to the session's agent
- [x] When the companion opened in a tab of its own instead, the page says so
  - evidence: test/plugin-ui/companion-page.test.ts: says that the companion opened in a tab of its own; test/plugin-worker/companion.test.ts answers beside: false
- [x] Without a running session the page says why the list is empty and offers to start the operator
  - evidence: test/plugin-ui/companion-page.test.ts: says why no session is listed and sends operator.launch
- [x] When the sessions cannot be read or the start fails, the page names the cause and the next step and keeps the choice
  - evidence: test/plugin-ui/companion-page.test.ts: refusal, ended session, broken request and unreadable sessions name cause and next step and keep the choice
- [x] The browser served by `oxo ui` shows no button "Companion"
  - evidence: test/plugin-ui/editor-head.test.ts: no button in a browser, and a stored companion page opens on the map
- [x] The page works with the keyboard and at 320 px width, in German and English
  - evidence: Reviewer's run of the built editor in headless Chromium with a fake Orca frame: 7 states in en and de at 320 px without horizontal overflow; Tab, Enter, arrow and Space reach, choose and start, focus ring and focus kept. Not clicked in Orca itself
- [x] `docs/live-check/companion-view-020-companion-page-orca.md` holds the click steps for the user
  - evidence: docs/live-check/companion-view-020-companion-page-orca.md holds the steps in en and de; its fixture test/fixtures/unlisted-workspace/plugin.oxo exists
