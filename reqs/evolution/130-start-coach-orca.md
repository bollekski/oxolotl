---
type: story
blocked_by: [evolution/120-bundled-coach-brief]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 0bed166a62230b195b1290c135b81fa1835f30e5
verified: a2e1d4c7a5d075ae72d7f10f36ff0753bcd6495c review
---
# The head's "Agents" menu starts operator, companion and coach, in Orca

## Goal
In Orca the user starts each agent at their side from one place in the head, the coach included, without the command line.

## Context
- Decided with the user on 2026-12-16; replaces the start of the coach from a settings section: starting an agent is an action, not a setting.
- The menu takes the place of the operator button with the logo and of the button "Companion". Its button carries the visible label "Agents", so the user does not forget the companion (reason of feature `companion-view`).
- Accepted consequence: the operator takes two clicks instead of one.
- Today only `oxo evolve` starts the coach by hand. `Evolution.startCoach` (`src/logic/evolution/index.ts`) refuses with a reason while evolution is off, while a proposal or candidate waits for an answer, and for an invalid setting. The UI facade has no request for evolution yet.
- Proposals stay out of the views; the user answers them in the coach's terminal.
- The head is `src/host/plugin-ui/editor-head.ts`; `src/host/plugin-ui/views.ts` mounts it with the operator's action from `settings/operator.ts`. The companion page stays as it is.
- Design: deliberately without design (user, 2026-12-16).
- Size: one head control, one read and one start request for the coach, one settings section that only shows, with texts and tests, which fits a session.

## Acceptance criteria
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
