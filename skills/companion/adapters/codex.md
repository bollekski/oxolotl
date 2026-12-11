# Codex

Measured with Codex CLI 0.175.0 on Linux, 2026-12-10.

- **Transcript**: one rollout per thread,
  `~/.codex/sessions/YYYY/MM/DD/rollout-<time>-<threadId>.jsonl`, append-only. Its first line,
  `session_meta`, names `cwd` and `source` (an object `{"subagent": …}` for a subagent).
- **Live session**: nothing maps a running Codex to its thread. Take the newest changed rollout
  with that `cwd` and no subagent `source`, in today's and yesterday's folders. Two Codex
  sessions in one folder look alike in the files: ask the human, or go by the terminal.
- **Fresh conversation** (`/new`): a new rollout with the same `cwd`, written with its first
  message.
- **Turn end**: a line with `"type":"task_complete"`; interrupted: `turn_aborted`. A question
  waits as an open `function_call` `request_user_input`. A permission wait leaves no mark: an
  open tool call looks like a long command.
- **Turn content**: human: `item_completed` with `item.type: "UserMessage"`. Answer: items
  `AgentMessage` (`phase` `final_answer` closes the turn). Files: item `FileChange` with
  `changes` keyed by path; a shell edit shows only as `CommandExecution`. Skip
  `token_count`, `turn_context`, `reasoning` and the first `role: "user"` message (injected
  instructions).
- **Sandbox**: Codex runs shell commands in a sandbox with its own process namespace. It sees no
  other process, so it cannot find a session by its process; files under the home folder stay
  readable.
