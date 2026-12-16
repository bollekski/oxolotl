---
type: story
blocked_by: [evolution/120-bundled-coach-brief]
refs: [docs/evolution.md]
disposition: ready-for-agent
---
# Settings show evolution and start the coach, in Orca

## Goal
In Orca the user sees whether and when the project evolves, and starts the coach without the command line.

## Context
- Decided with the user on 2026-12-16, while shaping `runs-list`. Today only `oxo evolve` starts the coach by hand.
- Design: `docs/designs/app-shell/workspace/` (`demo.html`, `demo.js`, `texts.js`, `ui.css`), scene `settings`, section "Evolution". The draft's button opens a proposal of the coach; here it starts the coach. Proposals stay out of the views, and the user answers them in the coach's terminal.
- The settings page is `src/host/plugin-ui/settings/page.ts`; its sections open one at a time, and "Set up" starts the operator.
- `Evolution.startCoach` refuses with a reason while evolution is off, while a proposal or candidate waits for an answer, and for an invalid setting. The UI facade has no request for evolution yet.
- Size: one settings section, one read and one start request, with texts and tests, which fits a session.

## Acceptance criteria
- [ ] Settings show a section "Evolution" whose summary names the setting: off, on demand, after each run, or after a number of items
- [ ] The open section says in one or two sentences what the coach does, and shows the autonomy level
- [ ] "Start coach" starts a coach session in a terminal; the section shows the start until it is done or failed and then offers "Show terminal"
- [ ] With evolution off, the section says so and offers the setup instead of the start
- [ ] While a proposal waits for an answer, the section names its file, says that the answer belongs in the coach's terminal, and offers no start
- [ ] An invalid setting or a refused start names the cause and the next step
- [ ] The section works with the keyboard and at 320 px width, in German and English
- [ ] `skills/oxo-operator/possibilities.md` names the way to start the coach from the window
- [ ] `docs/live-check/evolution-130-start-coach-orca.md` holds the click steps for the user
