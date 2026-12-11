---
type: story
refs: [docs/orca-facts.md]
disposition: ready-for-agent
review: required
---
# Agents of a run commit in their worktree without an approval review

## Goal
An agent that oxolotl starts, in the main checkout or in a run's linked worktree, commits its
work inside its sandbox, without asking a person or a reviewer model. Today every `git commit`
of a sandboxed agent escalates, and the escalations cost about a third of the agent's tokens
(source: conversation with the user, 2026-12-08). Codex is the first adapter; claude runs in
Orca with `--permission-mode auto` and does not show the problem.

## Context
Measured on 2026-12-08 with codex-cli 0.174.0 on Linux, from codex's source (tag
`rust-v0.174.0`, paths under `codex-rs/`) and throwaway runs of `codex sandbox`:

- Orca starts codex with `--approve-for-me` (the user's agent setting "Approve for me"):
  sandbox `workspace-write` plus an automatic reviewer for every escalation. That flag selects
  the legacy sandbox configuration, so a permission profile (`default_permissions`,
  `[permissions.<name>]`) in codex's config has no effect while it is set. Only the Orca
  setting "Use Codex's own settings" lets a profile apply.
- `workspace-write` keeps `.git`, `.agents`, `.codex` and `.aws` read-only inside the
  writable root (`protocol/src/permissions.rs:891`). `git add` and `git commit` fail and the
  agent escalates.
- An absolute path `<repo>/.git` in `[sandbox_workspace_write] writable_roots` (legacy) or
  `".git" = "write"` under `":workspace_roots"` in a profile lets `git commit` run in the
  sandbox (measured).
- A linked worktree also protects its resolved gitdir (`permissions.rs:2394`). A commit there
  needs two writable entries, `<repo>/.git` and `<repo>/.git/worktrees/<name>`; `.git` alone
  fails on `index.lock` (measured, legacy and profile). Whether `<repo>/.git/worktrees` covers
  every worktree is not measured.
- codex takes `--add-dir <dir>` for further writable folders and `-c key=value` for config
  overrides. `orca agent launch` and `orchestration worker-start` take no rights flag; the hook
  `agent.launch.before` may change the launch command. Whether appended flags reach a worker is
  not measured (`docs/orca-facts.md`, "Rights of a started agent", "Not measured").
- A writable `.git` lets the agent write hooks and `config` that later run outside the sandbox.
- Command allow rules (`prefix_rule`, `decision = "allow"`) run a matched command with no
  sandbox at all (`core/src/exec_policy.rs:498`). They match only plain commands: `VAR=x cmd`,
  heredocs, redirects, subshells and shell functions make codex match the whole
  `bash -lc "<script>"` instead (`shell-command/src/bash.rs:29`, `exec_policy.rs:974`). A rule
  on `git commit` is therefore weaker than a writable gitdir and misses `git commit -F - <<EOF`.
- The reviewer reads the last 40 transcript entries, up to about 30,000 tokens
  (`guardian-context/src/preparation/transcript.rs:69`); no setting limits it further. From
  2026-12-01 to 2026-12-08 the reviewer used 35.7 million input tokens (91 % cached) in 775 calls,
  46,000 on average, 127,000 at most.
- Since `934e489` `oxo` runs in codex's sandbox: a synchronous child process with piped stdin
  failed there with `EPERM`. Measured for `oxo show` only, not for writing commands.
- Rejected for now: give run agents full access (`--dangerously-bypass-approvals-and-sandbox`, the
  Orca setting "Full access"). No reviews, but the agent gets every right of the user, network,
  Docker and SSH agent included. The user may pick it instead; record that as a decision here.

Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] The facts above stand with version and date in the facts file of the adapter that binds codex, and the unmeasured points are measured or still marked
- [ ] A codex worker that a run starts in a linked worktree commits on its branch, and its session log shows no escalation for `git add` or `git commit`
- [ ] A codex agent in the project's main checkout commits, and its session log shows no escalation for `git add` or `git commit`
- [ ] Such an agent still fails to write a file in a sibling repository or in another worktree of the same repository
- [ ] `oxo set`, `oxo criterion` and `oxo built` run inside codex's sandbox without escalation
- [ ] Only the runner adapter and the agent catalog name codex, its flags or its config keys; the runner contract names the capability (a writable git dir for the agent's checkout)
- [ ] `oxo check` and `npm run verify` pass
