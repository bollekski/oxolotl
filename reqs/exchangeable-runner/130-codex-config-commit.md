---
type: story
disposition: ready-for-agent
built: 3491ed7c131a02d9e67f1417a4aa1e7bc14bc041
---
# Codex agents commit without an approval review, by codex configuration alone

## Goal
A codex agent commits its work inside its sandbox, in a repository's main checkout and in a linked
worktree, without asking a person or a reviewer model. Today every `git commit` of a sandboxed
agent escalates, and the escalations cost about a third of the agent's tokens.

The cause is codex's sandbox, so the fix is codex configuration on the user's machine.
oxolotl's code stays unchanged (decision of the user, 2026-12-11). This replaces
exchangeable-runner/110-agents-commit-in-sandbox.

## Context
Measured on 2026-12-08 with codex-cli 0.174.0 on Linux, from codex's source and throwaway runs of
`codex sandbox`:

- `workspace-write` keeps `.git` read-only inside the writable root, so `git add` and
  `git commit` fail and the agent escalates.
- An absolute path `<repo>/.git` in `[sandbox_workspace_write] writable_roots` (legacy
  configuration) or `".git" = "write"` under `":workspace_roots"` in a permission profile lets
  `git commit` run in the sandbox.
- A linked worktree also protects its resolved gitdir. A commit there needs `<repo>/.git` and
  `<repo>/.git/worktrees/<name>` writable. Whether `<repo>/.git/worktrees` covers every worktree
  is not measured.
- The runner starts codex with `--approve-for-me` (the user's agent setting "Approve for me").
  That flag selects the legacy configuration, so a permission profile has no effect while it is set.
  Only the setting "Use Codex's own settings" lets a profile apply.
- Command allow rules (`prefix_rule`, `decision = "allow"`) run a matched command with no sandbox
  and miss `git commit -F - <<EOF`.

The user accepts that the agent can write the whole shared `.git`, hooks and `config` included
(decision of 2026-12-11).

Budget for live measurements: two codex sessions with a cheap model, low effort and one short
commit task each, in a disposable repository (decision of 2026-12-11).

Design: deliberately without design (no visible change).

## Local settings and rollback (2026-12-12)

Codex CLI 0.177.3 on Linux. Keep workspace-write and Approve for me. In the trusted
main checkout, the local .codex/config.toml contains

```toml
[sandbox_workspace_write]
writable_roots = ["<absolute path of the checkout>/.git"]
```

The shared .git/info/exclude contains `/.codex/config.toml` to keep these absolute paths
local. Global settings stay unchanged. Start a fresh session to pick up the file.
The grant includes shared Git hooks, config and refs. Direct writes to the other checkout
were denied. Shared Git metadata still lets a trusted agent affect other branches.

For each new linked checkout, before starting its worker, set writable_roots in that
checkout’s own .codex/config.toml to the two absolute paths printed there by
`git rev-parse --path-format=absolute --git-common-dir --git-dir`. Merge into any existing
table. The worktrees parent directory alone left the concrete gitdir protected.
For an untrusted checkout, local configuration is ignored. The live probes passed the
same array explicitly via `-c sandbox_workspace_write.writable_roots=...`.

To undo, remove the added roots in each checkout and delete the table or file if empty.
Remove the added exclude line after removing the local files. Restart the sessions.

## Acceptance criteria
- [x] A codex agent in a repository's main checkout commits, and its session log shows no escalation for `git add` or `git commit`
  - evidence: Codex 0.177.3 --approve-for-me, gpt-6-luna low, session 01a26be1-d589-7031-845e-add36f0d5649, main 95a9eb4. One sandboxed add and commit, no escalation.
- [x] A codex worker in a linked worktree commits on its branch, and its session log shows no escalation for `git add` or `git commit`
  - evidence: Session 01a26be1-f31b-78b1-adb7-1402f6c623bd, linked branch worker bfa3c11. One sandboxed add and commit, no escalation.
- [x] Such an agent still fails to write a file in a sibling repository, or in another worktree's files outside the git metadata
  - evidence: codex sandbox with trusted local settings denied touch ../worker/forbidden from main and ../main/forbidden from worker with Read-only file system.
- [x] `oxo set`, `oxo criterion` and `oxo built` run inside codex's sandbox without escalation
  - evidence: In each sandbox, oxo set probe disposition ready-for-agent, oxo criterion probe 1 --evidence and oxo built probe succeeded. Each oxo check returned zero findings.
- [x] The changed settings are recorded in this story, so the user can apply or undo them by hand
  - evidence: Local settings and rollback above. In the actual main checkout codex sandbox confirmed .git writable and the parent protected.
- [x] The build changes no file under `src/` or `test/`, and not `orca-plugin.json`
  - evidence: git status and the scoped diff show no changes to src/, test/ or orca-plugin.json.
