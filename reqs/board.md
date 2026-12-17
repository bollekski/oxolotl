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
- **Change:** a third view "Board" under Work with the columns Open, In progress and Done; a pipeline chosen per item.
- **Why:** the user wants to see the state and what needs them now. A new look for the list alone was offered and not chosen.

## Decisions (user, 2026-12-17)
Board:
- It is a third view beside Map and List. The North Star asks new work to keep the number of concepts; the user was told and chose the third view knowingly, because the list also carries todos, debts, search, findings and capture.
- Three columns: Open, In progress, Done. "Needs you" is no column but a mark on the card, in two strengths: a pulsing frame while an agent stands still and waits for the user; a colored sign before the reason, without a frame, when something depends on the user and nobody waits (merge missing with the branch symbol, review unmet after all fix rounds, information missing). The calm frame of the draft was struck by the user on seeing the built board. The card always names the reason in words. Marked cards stand at the top of their column, and the column head counts them. Nothing pulses under reduced motion.
- No sub-columns for build and review: steps differ per pipeline, so each card shows its own steps, the current one with its agent and since when.
- Stories and bugs by default; todos and debts through a filter. The feature stands small above the title, and a filter narrows to an epic or feature. Features without stories do not appear; the map shows them.
- Blocked cards in Open are dimmed and name their blocker.
- Done shows what was delivered this week, or on choice today or at any time; of these the 20 delivered last, newest first, struck through and dimmed, then "Show older". The count follows the choice. A click on any card opens the details the list opens.
- In both hosts, Orca first, then the herdr app.

Look: the structure of the board the user showed (large rounded columns, spaced capitals as headings, a large count at the right, airy cards with a title of two lines and a status line below). Colors and fonts come from the host. No clock, date or sidebar.

Pipeline per item:
- An item can name its pipeline; without one, `default` applies. The pipeline bundles steps with agent, model and effort, so it also decides whether there is a review. Agents per step and item were rejected as a further concept; composing a run still changes them for one run.

Dragging:
- Open to In progress starts the item at once with the pipeline its card shows; for five seconds it can be undone, and agents start only after that. Cards that miss information, and blocked ones whose blocker is neither delivered nor dragged along, refuse the drop and name the reason. With a worktree a blocker counts as delivered once it is merged.
- Several selected cards dragged together become one run with one coordinator, worked in board order, blockers first. One frame holds them, with pipeline and progress such as "2 of 4" in its head. When their pipelines differ, the board asks once which one applies to the group; the items keep their own. A group is merged as a whole. A running group takes no further cards.
- In progress to Done merges the branch when only the merge is missing. A run without a worktree has nothing to merge, so its cards move to Done by themselves.
- Cards of a running run stay, those of its group that no step has begun included: the user can tell the coordinator in its terminal.
- Every other move is locked.
- While a card is dragged, its place stays as an empty dashed frame. A column that takes it lights up and holds a dashed place of the card's height, which names what the drop does. A refusing column shows only the reason, in the warning color. These texts stand only in the column and go with the drag. Messages after an action float at the bottom right, move nothing and disappear after five seconds; a failure without a card stays until the next press.

No queue:
- A start never waits. With a worktree every run starts at once, however many work already. Without one, a second run is refused while the first works, as today, and the refusal names that run.
- A queue for starts beyond a limit was decided and drafted first. The user struck it on 2026-12-17, and the limit with it, because the limit only decided what waits.
- A run that fails stops no other run; its card names the reason.

Setting, per user and project, outside the repository:
- Whether runs work in a worktree (default: yes).

## Settled with the draft (user, 2026-12-17)
- Dropping a `ready-for-human` card opens a talk and the card stays in Open. Among several dragged cards it refuses the drop.
- In a narrow pane the columns are collapsible sections, one below the other. In progress is open at first, and every head keeps its count.
- The target column says before the release what the drop does, or why it is refused. A card dropped in its own column does nothing and reports nothing.
- The five seconds of undo belong to cards that start at once, and the countdown stands on the card or the group's frame.
- The question for the pipeline of a mixed group stands in the group's frame.
- Keyboard: Shift with right starts or merges a card, Space selects, Enter opens the details. With the mouse, Ctrl or Shift click selects.

## In the herdr app (user, 2026-12-17)
- The dragged card floats at the pointer, straight, as the browser shows it in Orca. When measuring shows that the app cannot redraw fast enough, it is left out.
- Closing the tab within the five seconds drops the start, and the card stays in Open. Orca starts the run at once instead. The herdr app leaves 250 ms for closing and ends the server that would start the run.
- The frame of a waiting card always pulses: the app does not tell a mod whether the user wants reduced motion.

## Draft
The draft is `docs/designs/board/board.html`; its page "Konzept" lists every allowed move. `rules.js` beside it holds the moves as the draft plays them. Of composing and the settings it shows only what this feature adds; the rest of these pages and the page Runs stay as built.

## Cut
`010` draws the views. `020` and `030` bring the worktree setting and the pipeline per item; they help without a board. `060` shows the board in Orca, `070` adds dragging, `080` brings both to the herdr app.
