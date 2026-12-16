# Run report of evolution/130-start-coach-orca

<!-- end-report:start -->
## End report

The head's "Agents" menu starts operator, companion and coach, in Orca

- Run: run_67bb786e42d4
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] On every page the head shows one button "Agents" that opens a menu with operator, companion and coach, each with a sentence saying what it does; the operator button and the button "Companion" are gone
  - evidence: src/host/plugin-ui/editor-head.ts mounts one agentsMenu in the head shared by all pages and no longer holds the operator or companion button; test/plugin-ui/editor-head.test.ts 'navigates the menu and starts the operator without a task' in en and de finds the entries with their sentences
- [x] "Operator" starts the operator as the button did; "Companion" opens the companion page
  - evidence: The same test in test/plugin-ui/editor-head.test.ts expects operator.launch with target operator and the page companion, with focus and pressed state on the Agents button
- [x] "Coach" starts a coach session in a terminal; the window shows the start until it is done or failed, and an invalid setting or a refused start names the cause and the next step
  - evidence: test/plugin-ui/editor-head.test.ts 'keeps a single launch visible until' covers pending, started and refused; 'offers setup only when off' covers an invalid setting with cause and next step; test/plugin-worker/project-settings.test.ts 'rechecks pending answers at launch' covers the refusal by the worker; test/logic/evolution.test.ts covers the launch in a terminal
- [x] With evolution off, the entry "Coach" says so and offers the setup instead of the start
  - evidence: test/plugin-ui/editor-head.test.ts 'offers setup only when off and prevents a coach start' expects the text and operator.launch with target setup; 'offers the setup again only after a pending operator start has ended' covers a pending start
- [x] While a proposal or candidate waits for an answer, the entry names its file, says that the answer belongs in the coach's terminal, and offers no start
  - evidence: test/plugin-ui/editor-head.test.ts expects the file, the hint to the coach's terminal and no request on activation; test/plugin-worker/project-settings.test.ts returns .oxolotl/evolution/proposals/rule.md as waiting
- [x] The settings show a section "Evolution" with the setting (off, on demand, after each run, or after a number of items) and the autonomy level; it starts nothing
  - evidence: src/host/plugin-ui/settings/page.ts only reads project.evolution; test/plugin-ui/editor-head.test.ts 'shows effective summaries in order' expects 'After 5 items · Autonomy level 3'; texts en and de name all four triggers
- [x] The browser served by `oxo ui` shows no entry "Companion"
  - evidence: test/plugin-ui/editor-head.test.ts 'offers no companion in a browser'; the menu served by oxo ui listed only Operator and Coach in headless Chromium
- [x] The menu opens, moves and closes with the keyboard, Esc returns the focus to its button, and it works at 320 px width, in German and English
  - evidence: mechanical check of the served editor in headless Chromium at 320 x 500 px, en and de, without a screenshot: arrows, Home and End move the focus, Esc closes and returns it to the button, Tab leaves; the menu spans 16 to 312 px, nothing overflows horizontally; test/plugin-ui/editor-head.test.ts covers the keys
- [x] `skills/oxo-operator/possibilities.md` names the way to start the coach from the window
  - evidence: skills/oxo-operator/possibilities.md, row 'Have the steps improve from past runs', names Agents and Coach in the Orca window header; the copies under .claude/skills and .agents/skills match
- [x] `docs/live-check/evolution-130-start-coach-orca.md` holds the click steps for the user, and existing live checks that name the replaced buttons name the menu
  - n/a: Dropped by the user's instruction of 2026-12-16 during the review: no new files under docs/live-check/. The new file is removed; the existing live checks for the head, settings, skill consent and companion page name the Agents menu.

### Worker points

- choice (build): Read evolution when Agents opens and recheck on launch. — A proposal may arrive after the menu opens.
- choice (build): Use the existing operator setup when evolution is off. — Setup already configures evolution and autonomy.
- choice (build): Keep Evolution read-only and show the autonomy explanation in the expanded section. — The trigger and level stay visible when collapsed.
- action (build): Follow docs/live-check/evolution-130-start-coach-orca.md in Orca. — Confirm the real terminal, keyboard focus and layout at 320 pixels in both languages and themes.
- choice (review): Fixed the four review findings directly instead of sending the item back — The step asks the reviewer to fix findings: a setup click during a pending operator start did nothing and re-enabled the operator entry; docs/components.md described the removed buttons; the test no longer checked focus and pressed state of the companion page; the eye icon was unused
- choice (review): Removed the two live-check files the build had added and marked criterion 10 as no longer applicable — Instruction of 2026-12-16 during the review: no screenshots and no live checks; existing live checks keep their corrected wording
- action (review): Open Agents in the Orca window and start the coach once — The review did not start a real coach session from the window; tests and a headless browser check cover the rest, and the current build is deployed

### Changed tests

- test/herdr-app/host.test.ts: changed, 0 lines removed, 1 added
- test/plugin-ui/editor-head.test.ts: changed, 79 lines removed, 173 added
- test/plugin-worker/project-settings.test.ts: changed, 1 lines removed, 25 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 1 added

### Tasks

- task_7a96cfaeb0d8 evolution/130-start-coach-orca build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 97583 tokens | Output: 14460 tokens | Cache read: 3893897 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 599151 ms | User messages: 0
- task_d7474a0ce636 evolution/130-start-coach-orca review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 42 tokens | Output: 17500 tokens | Cache read: 2221869 tokens | Cache write: 144995 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 613675 ms | User messages: 0
<!-- end-report:end -->
