# Codex

Measured with Codex CLI 0.175.0 and Claude Code 2.1.345 on Linux, 2026-12-11.

- **Own model**: Codex does not know its model id. It stands as `model` in the latest
  `turn_context` line of the session's rollout (`~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl`,
  the newest one with this `cwd`), and as default in `model = "<id>"` of `~/.codex/config.toml`.
- **Another OpenAI model**: the tool `spawn_agent` with `model` and `fork_turns: "none"`; a
  model change requires `fork_turns: "none"`, which also keeps the conversation from the reader.
  Measured values: `gpt-6.2-sol`, `gpt-6.2-astra`, `gpt-6.1-terra`, `gpt-6.1-sol`,
  `gpt-6-astra`, `gpt-6-sol`, `gpt-6-luna`, `gpt-5.6-luna`.
- **Another vendor's model**, when `claude` is on the `PATH`:
  `claude -p --model <model> --no-session-persistence "<prompt>"` from the project folder. It
  needs the network, which the sandbox blocks: ask for permission to run it outside the sandbox.
  Inside the sandbox it fails with `ENOTFOUND` after about 3 minutes of retries.
  `--output-format json` names the model in `modelUsage`.
