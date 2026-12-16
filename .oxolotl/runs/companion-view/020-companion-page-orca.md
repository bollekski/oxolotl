# Run report of companion-view/020-companion-page-orca

<!-- end-report:start -->
## End report

Button and page "Companion" in Orca

- Run: run_ecab658785c8
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (build): The editor stores "companion" as a page, and a browser that finds it opens the map — Orca drops the editor frame when its tab leaves the front, so the page must reopen; the browser offers no companion
- choice (build): Below 900 px the head shows only the eye icon, with tooltip and accessible name — The label would squeeze the path and tabs
- choice (build): The page adds the sentence that starting allows the companion to read the transcript and the records — The companion prompt states this consent, and oxo companion demands it first
- action (build): Click through docs/live-check/companion-view-020-companion-page-orca.md in Orca — The page was checked in Chromium with a fake Orca frame; a real start from the window has not been clicked
- choice (review): The review added a section "Companion" to docs/domain-model.md itself — It was the only finding: the new page shows the term, and the domain model defines each concept. The fix is a few lines of documentation, so no second fix round was started.
- action (review): Click through docs/live-check/companion-view-020-companion-page-orca.md in Orca — The page was checked by tests and in headless Chromium against a fake Orca frame, not in Orca itself; steps 2 to 4 start a real agent and cost tokens.

### Changed tests

- test/herdr-app/host.test.ts: changed, 0 lines removed, 1 added
- test/herdr-app/pane.test.ts: changed, 2 lines removed, 7 added
- test/plugin-ui/editor-head.test.ts: changed, 81 lines removed, 57 added
- test/plugin-worker/editor-state.test.ts: changed, 1 lines removed, 1 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_7cd7deab1197 companion-view/020-companion-page-orca build (completed) | Step: build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 54 tokens | Output: 47826 tokens | Cache read: 4948021 tokens | Cache write: 316436 tokens | Cost: 4.7204745 USD | Duration: 591444 ms | User messages: 0
- task_5a7579050dbc companion-view/020-companion-page-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 26 tokens | Output: 12803 tokens | Cache read: 1176323 tokens | Cache write: 133968 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 384557 ms | User messages: 0
<!-- end-report:end -->
