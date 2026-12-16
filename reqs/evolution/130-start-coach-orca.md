---
type: story
blocked_by: [evolution/120-bundled-coach-brief]
refs: [docs/evolution.md]
disposition: ready-for-agent
review: required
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
- [ ] On every page the head shows one button "Agents" that opens a menu with operator, companion and coach, each with a sentence saying what it does; the operator button and the button "Companion" are gone
- [ ] "Operator" starts the operator as the button did; "Companion" opens the companion page
- [ ] "Coach" starts a coach session in a terminal; the window shows the start until it is done or failed, and an invalid setting or a refused start names the cause and the next step
- [ ] With evolution off, the entry "Coach" says so and offers the setup instead of the start
- [ ] While a proposal or candidate waits for an answer, the entry names its file, says that the answer belongs in the coach's terminal, and offers no start
- [ ] The settings show a section "Evolution" with the setting (off, on demand, after each run, or after a number of items) and the autonomy level; it starts nothing
- [ ] The browser served by `oxo ui` shows no entry "Companion"
- [ ] The menu opens, moves and closes with the keyboard, Esc returns the focus to its button, and it works at 320 px width, in German and English
- [ ] `skills/oxo-operator/possibilities.md` names the way to start the coach from the window
- [ ] `docs/live-check/evolution-130-start-coach-orca.md` holds the click steps for the user, and existing live checks that name the replaced buttons name the menu
