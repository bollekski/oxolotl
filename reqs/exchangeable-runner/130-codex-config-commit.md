---
type: story
disposition: ready-for-agent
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

## Acceptance criteria
- [ ] A codex agent in a repository's main checkout commits, and its session log shows no escalation for `git add` or `git commit`
- [ ] A codex worker in a linked worktree commits on its branch, and its session log shows no escalation for `git add` or `git commit`
- [ ] Such an agent still fails to write a file in a sibling repository, or in another worktree's files outside the git metadata
- [ ] `oxo set`, `oxo criterion` and `oxo built` run inside codex's sandbox without escalation
- [ ] The changed settings are recorded in this story, so the user can apply or undo them by hand
- [ ] The build changes no file under `src/` or `test/`, and not `orca-plugin.json`
