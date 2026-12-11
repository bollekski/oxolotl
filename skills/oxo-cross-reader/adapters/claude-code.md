# Claude Code

Measured with Claude Code 2.1.345 and Codex CLI 0.175.0 on Linux, 2026-12-11.

- **Own model**: the system prompt names the exact model id.
- **Another vendor's model**, when `codex` is on the `PATH`: run it headless and read-only
  through the shell tool, with a timeout of 10 minutes:
  `codex exec -s read-only --ephemeral --skip-git-repo-check -C <project> -o <answer file> "<prompt>"`.
  `-m <model>` picks the model; without it Codex takes the `model` of `~/.codex/config.toml`.
  The header of its output names the model it ran on in a line `model: <id>`; the answer file
  holds the reader's last message. Codex itself does not know its model id.
- **Another Claude model**: the `Agent` tool with `model` set to `fable`, `opus`, `sonnet`
  or `haiku`, one that differs from yours; `subagent_type` `general-purpose`. Its report is the
  reader's answer.
