---
type: feature
prototype: docs/designs/board/
disposition: ready-for-agent
---
# A board shows the work by its state and starts it by dragging

## Goal
The user sees at a glance where the project's work stands and what needs them, ordered by state, and starts work by dragging a card to "In progress".

## Playback
Settled with the user in an interview of four rounds on 2026-12-17.
- **Today:** the map shows where work hangs in the tree, the list shows the same tree as text, and Runs shows runs. No view is ordered by the state of the work. Starting means composing a run. A second start without a worktree is refused while the first run works. A project with GitHub issues can use GitHub's own Kanban, which knows nothing of runs and agents.
- **Change:** a third view "Board" under Work with the columns Open, In progress and Done; a queue that takes whatever is started while other work runs; a pipeline chosen per item.
- **Why:** the user wants to see the state and what needs them now. A new look for the list alone was offered and not chosen.
- **Unchecked assumption:** the end of a run can start the next run on both runners, with every view closed. `board/040-chained-start-check` checks it before the queue is built.

## Decisions (user, 2026-12-17)
Board:
- It is a third view beside Map and List. The North Star asks new work to keep the number of concepts; the user was told and chose the third view knowingly, because the list also carries todos, debts, search, findings and capture.
- Three columns: Open, In progress, Done. "Needs you" is no column but a mark on the card, in two strengths: a pulsing frame while an agent stands still and waits for the user; a calm colored frame when something depends on the user and nobody waits (merge missing, review unmet after all fix rounds, information missing). The card always names the reason in words. Marked cards stand at the top of their column, and the column head counts them. Nothing pulses under reduced motion.
- No sub-columns for build and review: steps differ per pipeline, so each card shows its own steps, the current one with its agent and since when.
- Stories and bugs by default; todos and debts through a filter. The feature stands small above the title, and a filter narrows to an epic or feature. Features without stories do not appear; the map shows them.
- Blocked cards in Open are dimmed and name their blocker.
- Done shows the 20 items delivered last, newest first, struck through and dimmed, then "Show older". A click on any card opens the details the list opens.
- In both hosts, Orca first, then the herdr app.

Look: the structure of the board the user showed (large rounded columns, spaced capitals as headings, a large count at the right, airy cards with a title of two lines and a status line below). Colors and fonts come from the host. No clock, date or sidebar.

Pipeline per item:
- An item can name its pipeline; without one, `default` applies. The pipeline bundles steps with agent, model and effort, so it also decides whether there is a review. Agents per step and item were rejected as a further concept; composing a run still changes them for one run.

Dragging:
- Open to In progress starts the item at once with the pipeline its card shows; for five seconds it can be undone, and agents start only after that. Cards that miss information, and blocked ones whose blockers are not in progress, refuse the drop and name the reason.
- Several selected cards dragged together become one run with one coordinator, worked in board order, blockers first. One frame holds them, with pipeline and progress such as "2 of 4" in its head. When their pipelines differ, the board asks once which one applies to the group; the items keep their own. A group is merged as a whole. A running group takes no further cards.
- In progress to Done merges the branch when only the merge is missing. A run without a worktree has nothing to merge, so its cards move to Done by themselves.
- Waiting cards can be reordered and dragged back to Open; the cards that depend on a withdrawn blocker go back with it, and the board says so. Cards of a running run stay, those of its group that no step has begun included: the user can tell the coordinator in its terminal.
- Every other move is locked.

Queue:
- Whatever is started while no place is free waits in one queue. The end of a run starts the next one, also with every view closed. Each card is a run of its own with its own pipeline. Adding items to a running run was rejected: its coordinator's context would grow with each item, all items would share one pipeline, and report, hooks and merge would lose their fixed end.
- Blocked items may wait in the queue when their blockers are in progress too. With a worktree, an item waits until its blocker is merged, unless both belong to one group.
- The queue stops at every failure: a run stopped or deferred, a review unmet after its fix rounds, or a coordinator that died without reporting. This holds with worktrees too. Runs that already work go on; nothing new starts until the user decides.
- Queue and limit belong to the start itself, so board, composing and `oxo run start` follow the same rule.

Settings, per user and project, outside the repository:
- Whether runs work in a worktree (default: yes).
- How many runs work at once (default 3). Without a worktree it is always 1.

## Open, for the design session
- How the user lets a stopped queue go on.
- What dropping a `ready-for-human` card does: today "Start" on one opens a talk, while a run may take it too.
- How the pane shows the three columns at 320 CSS pixels. Proposal: collapsible sections, one below the other.

## Cut
`010` draws the views. `020` and `030` bring settings and pipeline per item, `040` checks the assumption, `050` builds the queue; they help without a board. `060` shows the board in Orca, `070` adds dragging, `080` brings both to the herdr app.
