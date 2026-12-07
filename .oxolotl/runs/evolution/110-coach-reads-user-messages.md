# Run report of evolution/110-coach-reads-user-messages

<!-- end-report:start -->
## End report

The coach reads the user's messages of every task in its range

- Run: run_7f7a7e6cfe80
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] `oxo` shows the user's messages of every task of an item's runs, each with time and text, within the window above and without Orca's text
  - evidence: `oxo messages <id> [--json]` (src/host/cli/main.ts, src/host/cli/messages.ts, runner.orca sessionMessages): every run listing the item, per task each message with `at` and `text` from the dispatch prompt to the next dispatch prompt in the session or its end, Orca notices and prompts left out; test/logic/runner-orca.test.ts "reads the user's messages of a claude task up to the next dispatch…", test/cli/messages.test.ts; reviewed on c8adaf4
- [x] A message typed in the same session after the task reported done appears: for evolution/090 the message of 2026-12-07 09:22 UTC, while its session still exists
  - evidence: Live on c8adaf4: `oxo messages evolution/090-step-writes --json` lists for task_84aa5f4a9060 the message at 2026-12-07T09:22:54.440Z ("markiere" diese session…), typed after worker_done; covered by test/logic/runner-orca.test.ts (message at 08:22 after completedAt 08:10)
- [x] A task whose session the agent no longer holds is named with the reason, not shown as a task without messages
  - evidence: test/logic/runner-orca.test.ts "names the reason when %s": "runner found no local session matching the dispatch" and "no worker took the task" as {unavailable}; text output "messages not available: <reason>"; live: task_b95c7ef4751f of evolution/090 shows "no worker took the task"
- [x] The command writes no file
  - evidence: test/cli/messages.test.ts compares git status --porcelain --untracked-files=all and the session folder listing before and after the call; messages.ts and sessionMessages only read
- [x] The coach's brief reads the user's messages of every item in its range as a correction, its range takes every delivery, and the section "Marked sessions" is gone
  - evidence: .oxolotl/evolution/coach.md: "Marked sessions" removed; section 1 range is every item whose run ended since the last history line, "whatever its delivery, wontfix included"; corrections read `oxo messages <id> --json` of every item, done line needs a row per task
- [x] `docs/evolution.md`, "Corrections by people", names the user's messages in factory tasks, where they live and how long
  - evidence: docs/evolution.md "Corrections by people", bullet "Messages in factory tasks": what they are, that they live only in the agent's session as long as it keeps it, read live by `oxo messages`, only the count stays in the end report
- [x] `oxo check` and `npm run verify` pass
  - evidence: On c8adaf4: `npm run verify` passed (97 files, 1302 tests), `oxo check`: "No findings."

### Tasks

- task_62886bda04ba evolution/110-coach-reads-user-messages claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 76 tokens | Output: 32001 tokens | Cache: 4079286 tokens | Cost: 2.5600893 USD | Duration: 522673 ms
- task_77fc2cf1019e evolution/110-coach-reads-user-messages review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 26 tokens | Output: 7848 tokens | Cache: 728323 tokens | Cost: nicht verfügbar (agent did not report a cost attributable to the task) | Duration: 256243 ms
<!-- end-report:end -->
