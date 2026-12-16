---
type: feature
first_delivered: true
---
# Runs as one list, with the chosen run beside it

## Goal
The page Runs is one list of cards without a submenu: running runs, then finished ones. A run opens beside the list, or in its place in a narrow pane. Composing a run happens on the same page and shows which runs will start.

## Playback, confirmed by the user on 2026-12-16
- **Today:** the page Runs shows a plain list beside the chosen run, and composing a run opens a dialog. The bell in the head counts waiting agents and opens Runs.
- **Change:** cards in two groups, the run beside the list, and composing as a page with a preview of the runs that will start. Both hosts get it.
- **Basis:** the draft the user approved on 2026-12-16 as good for now. No assumption needs a check before the build, except dragging in the herdr app, which its story tries first.

## Decisions (user, 2026-12-16)
- No side menu, no second row of tabs and no burger menu inside oxolotl: the host already uses the edges.
- Every run has a card of its own, so entries are visibly apart.
- Questions are left out for now: no area "Waiting for you", no proposals of the coach, no earlier answers. The user answers in the terminal. This replaces the earlier decisions of the same day on question cards, answers and their order.
- Composing a run keeps the full scope of today's views: offer, order, steps per item, worktree, parallel, agent, model and effort per step, limit and preconditions.
- Items are reordered by dragging in all views, since the herdr app can carry it. The draft's buttons do not replace dragging.
- The start of the coach from the window belongs to `evolution`.
- This feature comes after `companion-view`.

## Why questions are left out
Read in the code on 2026-12-16, for whoever takes them up again:
- No request of `src/host/ui-facade.contract` lists or answers a question. `runner.contract` takes the answer to a worker's question only from the coordinator's own session.
- The coordinator reports a question to the user with `oxo run needs-user` only when the run has a hook on `user.needed`, and nothing stores the question or its answer.
- Proposals of the coach lie under `.oxolotl/evolution/proposals/`. The coach asks in its own terminal and carries out the answer itself; oxolotl does not keep that terminal.

## Design
`docs/designs/app-shell/workspace-list/` (`demo.html`, `list.js`, `list.css`) with `demo.js`, `texts.js` and `ui.css` from `docs/designs/app-shell/workspace/`. Scenes that hold: `runs`, `sort`, `limit`, `report`, `start`, `loading`, `empty`, `error`. Board: `docs/designs/app-shell/workspace-top/board.html`, layout "Eine Liste"; its other layouts are earlier drafts kept for comparison.

This spec wins where the draft differs:
- Leave out "Waiting for you" with its line for nothing open, question cards, "Your answers", "Answers to the coach" and the scenes `overview`, `questions`, `log` and `coach`.
- Keep what today's run shows and the draft omits: "Show terminal", "Merge" with its messages, the points of the workers, the hook actions and the notices.
- Reorder by dragging, with the keyboard as second way.
- The herdr app keeps its button for composing a run, which the draft shows in Orca only.

## Cut
1. `010-list-orca`: list and run in Orca.
2. `020-list-herdr`: the same in the herdr app.
3. `030-compose-orca`: composing a run as a page with the preview, in Orca.
4. `040-compose-herdr`: the same in the herdr app, with dragging.
