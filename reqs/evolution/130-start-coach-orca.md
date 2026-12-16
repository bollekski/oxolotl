---
type: story
blocked_by: [evolution/120-bundled-coach-brief]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
built: 0bed166a62230b195b1290c135b81fa1835f30e5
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
  - evidence: editor-head.ts mounts one agentsMenu across pages. editor-head.test.ts checks the three entries and both languages.
- [x] "Operator" starts the operator as the button did; "Companion" opens the companion page
  - evidence: editor-head.test.ts exercises operator.launch with target operator and navigation to the companion page.
- [x] "Coach" starts a coach session in a terminal; the window shows the start until it is done or failed, and an invalid setting or a refused start names the cause and the next step
  - evidence: editor-head.test.ts covers pending, successful and refused launches and invalid settings. plugin-worker/project-settings.test.ts checks refusal after a stale read. logic/evolution.test.ts checks terminal launch.
- [x] With evolution off, the entry "Coach" says so and offers the setup instead of the start
  - evidence: editor-head.test.ts checks that off offers setup and sends operator.launch with target setup.
- [x] While a proposal or candidate waits for an answer, the entry names its file, says that the answer belongs in the coach's terminal, and offers no start
  - evidence: plugin-worker/project-settings.test.ts checks the waiting path. agents-menu.ts displays the file and terminal instruction and editor-head.test.ts checks that activation sends nothing.
- [x] The settings show a section "Evolution" with the setting (off, on demand, after each run, or after a number of items) and the autonomy level; it starts nothing
  - evidence: settings/page.ts and evolution.ts render all four triggers and autonomy without a launch. editor-head.test.ts checks threshold 5 and level 3.
- [x] The browser served by `oxo ui` shows no entry "Companion"
  - evidence: editor-head.test.ts checks that the browser omits Companion and restores a saved companion page to Map.
- [x] The menu opens, moves and closes with the keyboard, Esc returns the focus to its button, and it works at 320 px width, in German and English
  - evidence: editor-head.test.ts covers keyboard navigation, Escape focus and both locales. style.ts bounds menu width to the viewport and wraps tabs below 420px. Live steps cover 320px.
- [x] `skills/oxo-operator/possibilities.md` names the way to start the coach from the window
  - evidence: skills/oxo-operator/possibilities.md gives the Agents and Coach menu path. Both project skill copies were refreshed.
- [x] `docs/live-check/evolution-130-start-coach-orca.md` holds the click steps for the user, and existing live checks that name the replaced buttons name the menu
  - evidence: docs/live-check/evolution-130-start-coach-orca.md covers the menu states. Companion, operator, consent and app shell checks use the new navigation.
