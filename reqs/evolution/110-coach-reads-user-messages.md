---
type: story
blocked_by: [evolution/100-user-messages-count]
refs: [docs/evolution.md]
review: required
---
# The coach reads the user's messages of every task in its range

## Goal
The coach finds what a person said in a factory task, also after the task reported done, for any
agent the runner starts, without a note in its brief.

## Context
Decided with the user on 2026-12-07. Replaces the section "Marked sessions" of
`.oxolotl/evolution/coach.md` (commit 20d708c): it named one session of one agent and stayed in
the brief for good. That mark was the user's message after `worker_done` in the session of
evolution/090; this item is its first case.

- The window of a task runs from its start to the next dispatch in the same session or the end of
  the session. A merge does not end it: work also happens on the default branch.
- `oxo` reads the messages live through the runner contract and stores them nowhere. They last
  as long as the agent keeps its session; after that the count of
  evolution/100-user-messages-count stays.
- The coach's range: every item whose run ended since the last line of
  `.oxolotl/evolution/history.md`, whatever its delivery, `wontfix` included.
- Proposal: `oxo messages <item> [--json]`, per task its messages with time and text.

## Acceptance criteria
- [ ] `oxo` shows the user's messages of every task of an item's runs, each with time and text, within the window above and without Orca's text
- [ ] A message typed in the same session after the task reported done appears: for evolution/090 the message of 2026-12-07 09:22 UTC, while its session still exists
- [ ] A task whose session the agent no longer holds is named with the reason, not shown as a task without messages
- [ ] The command writes no file
- [ ] The coach's brief reads the user's messages of every item in its range as a correction, its range takes every delivery, and the section "Marked sessions" is gone
- [ ] `docs/evolution.md`, "Corrections by people", names the user's messages in factory tasks, where they live and how long
- [ ] `oxo check` and `npm run verify` pass
