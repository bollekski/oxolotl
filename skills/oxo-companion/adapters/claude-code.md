# Claude Code

Measured with Claude Code 2.1.341 on Linux, 2026-12-10.

- **Transcript**: `~/.claude/projects/<slug>/<sessionId>.jsonl`, append-only. `<slug>` is the
  absolute working folder with every character outside `[A-Za-z0-9]` replaced by `-`.
- **Live session**: each running process keeps `~/.claude/sessions/<pid>.json` with `sessionId`,
  `cwd`, `status` (`busy`, `idle`, `waiting`) and `waitingFor` (`permission prompt`,
  `input needed`). Check that `pid` is alive. `status` leaving `busy` is the cheapest turn-end
  signal.
- **Fresh conversation** (`/clear`): the pid file switches `sessionId` at once. The newest
  `.jsonl` in the folder is no safe pick then: the old file still gets metadata lines.
- **Turn end**: a line with `"subtype":"turn_duration"`. Interrupted: a `user` entry with text
  `[Request interrupted by user`. A wait shows only in the pid file.
- **Turn content**: entries with a `uuid`; skip the rest. Human: `type: "user"` with string
  `message.content` and no `isMeta`. Answer: `type: "assistant"` text blocks. Question:
  `tool_use` `AskUserQuestion`, answer in the result's `toolUseResult.answers`. Files: `tool_use`
  `Write` or `Edit` with `input.file_path`. With code mode on (`repl-mode` line), tool calls
  sit inside the `REPL` call's `input.code` and reach the transcript only when it returns.
- **Companion check**: assistant entries of a session that runs this skill carry
  `"attributionSkill":"oxo-companion"`.
- **Background events**: the `Monitor` tool turns each stdout line of a command into a
  notification, when the session has it.
