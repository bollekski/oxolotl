---
type: story
blocked_by: [companion-view]
disposition: ready-for-agent
review: required
---
# Runs as cards in one list, with the run beside it, in Orca

## Goal
In Orca the user sees at a glance which runs are running and which have ended, and reads one without losing the list.

## Context
- Spec, decisions and deviations from the draft: feature `runs-list`.
- Design: `docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`; scenes `runs`, `sort`, `limit`, `report`, `loading`, `empty`, `error`.
- Today: `src/host/plugin-ui/runs/` with `page.ts` (list, polling, selection), `detail.ts` (the run), `model.ts` (states) and `css.ts`. The requests `runs.list`, `runs.now`, `runs.points`, `runs.actions` and `runs.merge` already answer everything the page needs.
- Proposal: a run that is stopped, or whose state is unknown or unreadable, stands in the lower group and names its state.
- Size: one page over existing requests, with its model, styles, texts and tests, which fits a session.

## Acceptance criteria
- [ ] The page shows one card per run in two groups with their counts, running runs above finished ones, newest first in each group
- [ ] A card names the run, its state and its start; a running run also shows its current task and how many of its tasks are done
- [ ] A run that ends while the page is open moves to the lower group without a reload
- [ ] From 800 px of width a chosen run opens beside the list and its card is marked; closing it leaves the list alone
- [ ] Below 800 px the run takes the place of the list, and a way back returns to the list with the focus on that run's card
- [ ] The run shows its tasks with their states, its facts, "Show terminal", "Merge", the points of the workers, the hook actions and its notices, each under the same conditions as before
- [ ] The page shows no question, no proposal of the coach and no earlier answers
- [ ] Loading, no run yet, a failed read and content are told apart; the empty page offers to compose a run, the error names cause and next step
- [ ] The page works with the keyboard and at 320 px width, in German and English
- [ ] `docs/live-check/runs-list-010-list-orca.md` holds the click steps for the user
