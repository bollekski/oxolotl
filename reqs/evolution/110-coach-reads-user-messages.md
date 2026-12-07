---
type: story
blocked_by: [evolution/100-user-messages-count]
refs: [docs/evolution.md]
review: required
built: d045d6557928bf24d0823bfdd1c01fbd2fa0e7c1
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
- [x] `oxo` shows the user's messages of every task of an item's runs, each with time and text, within the window above and without Orca's text
  - evidence: `oxo messages <id> [--json]` (src/host/cli/main.ts, src/logic/runner.orca/session-usage.ts sessionMessages): every run listing the item, per task each message with `at` and `text`, from the dispatch prompt to the next dispatch in the session or its end, Orca notices and prompts left out; test/logic/runner-orca.test.ts "reads the user's messages of a claude task up to the next dispatch…", test/cli/messages.test.ts; commit fb9a7f6
- [x] A message typed in the same session after the task reported done appears: for evolution/090 the message of 2026-12-07 09:22 UTC, while its session still exists
  - evidence: Live on fb9a7f6: `oxo messages evolution/090-step-writes` lists for task_84aa5f4a9060 the message at 2026-12-07T09:22:54.440Z ("markiere diese session…"), typed after worker_done; the same case in test/logic/runner-orca.test.ts (message at 08:22 after completedAt 08:10)
- [x] A task whose session the agent no longer holds is named with the reason, not shown as a task without messages
  - evidence: Unavailable tasks carry the reason: test/logic/runner-orca.test.ts "names the reason when the agent no longer holds its session" ("runner found no local session matching the dispatch") and "…no worker took the task"; text output "messages not available: <reason>"
- [x] The command writes no file
  - evidence: test/cli/messages.test.ts compares `git status --porcelain --untracked-files=all` of the project and the session folder listing before and after the call: unchanged; the command only reads (no write in messages.ts, sessionMessages)
- [x] The coach's brief reads the user's messages of every item in its range as a correction, its range takes every delivery, and the section "Marked sessions" is gone
  - evidence: .oxolotl/evolution/coach.md: section "Marked sessions" removed; section 1 range is every item whose run ended since the last history line "whatever its delivery, wontfix included"; corrections list reads `oxo messages <id> --json` of every item, its done line requires a row per task
- [x] `docs/evolution.md`, "Corrections by people", names the user's messages in factory tasks, where they live and how long
  - evidence: docs/evolution.md "Corrections by people": bullet "Messages in factory tasks" names what they are, that they live only in the agent's session as long as the agent keeps it, read live by `oxo messages`, only the count stays in the end report
- [x] `oxo check` and `npm run verify` pass
  - evidence: `npm run verify` passed (97 files, 1302 tests) and `oxo check` reported "No findings." on fb9a7f6
