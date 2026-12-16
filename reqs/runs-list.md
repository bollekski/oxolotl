---
type: feature
---
# Runs as one list, with what waits for the user on top

## Goal
The page Runs is one list without a submenu: what waits for the user, then running and finished runs. A run opens beside the list, or in its place in a narrow pane, and the user can act on a coach's proposal there.

## Context
Design: `docs/designs/app-shell/workspace-list/`, `demo.html`, `list.js`, `list.css`; it loads `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`. The user approved it on 2026-12-16 as good for now. Board: `docs/designs/app-shell/workspace-top/board.html`, layout "Eine Liste"; the layouts "Menü oben" and "Mit Seitenmenü" are earlier drafts kept for comparison. Scenes: `overview`, `questions`, `runs`, `sort`, `log`, `coach`, `limit`, `report`, and `start` for composing a run.

Decided with the user on 2026-12-16:
- No side menu, no second row of tabs and no burger menu inside oxolotl: the host already uses the edges.
- Every question and every run has a card of its own, so entries are visibly apart.
- Earlier answers appear in the run they belong to, answers to the coach under Evolution.
- Order: the list and the coach's card first. Answering a run's questions in the views comes last, because the terminal is quick to reach.
- Composing a run keeps the full scope of today's views: offer, order, steps per item, worktree, parallel, agent, model and effort per step, limit and preconditions. The draft adds a preview of the runs that will start.

Known on 2026-12-16:
- Today's views: `src/host/plugin-ui/runs/`, `src/host/plugin-ui/start/`, and their native counterparts in `src/host/herdr-app/mod/views/`.
- A search of `src/host/ui-facade.contract` found no request that lists or answers a run's questions. `runner.contract` takes the answer to a worker's question only from the coordinator's own session.

## Next step
Shape this feature with the user, then cut it into stories for both hosts. Start after `companion-view`.

Open:
- The draft reorders items with buttons, today's view by dragging and arrow keys. Which of them stay is not decided.
- How a view receives a coach's proposal and returns the answer.
- Whether composing a run becomes a feature of its own.
