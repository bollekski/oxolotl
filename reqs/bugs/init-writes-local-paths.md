---
type: bug
pipeline: cheaper
---
# Init from the plugin writes paths of one computer into hook files that Git tracks

## Goal
A project set up from the plugin can be committed and shared: no file that a teammate gets through
Git holds a path of someone else's computer.

## Context
Happened in this repository on 2026-12-16. `init`, run from the sources with Orca's runtime, changed
`.claude/settings.json` and `.codex/hooks.json` from `oxo-activity-hook` to
`env ELECTRON_RUN_AS_NODE=1 "/opt/Orca/orca-ide" "/home/<user>/…/src/host/activity-hook/index.ts"`.

- Cause: `hookInvocation` in `src/host/cli-invocation/index.ts` returns the binary's name only from
  the built package. From `.ts` sources, as in the plugin, it returns `sourceInvocation` with the
  absolute paths of the runtime and the script. `enterHook` in `src/host/cli/agent-hooks.ts` writes
  that into the project files `hooksOf` of the agent catalog names.
- Both files are project settings a team usually commits. On another computer the command points to
  files that are not there, and the paths show the user name and folders of whoever ran init.
- Init replaces an existing command with its own, so on a project where one person uses the npm
  package and another the plugin, each init changes the tracked files again.
- The plugin has to work without Node and npm, so the bare name is no general answer: `oxo` may be
  missing from `PATH`. The builder picks the way per agent, such as a settings file of the agent
  that stays local, and measures for claude and codex that the hooks run from there.
- `AGENTS.md` already avoids the case here: it refreshes the skills with the built CLI.

Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] After init from the plugin's sources in a fresh Git project, no file that `git add -A` would stage holds an absolute path of the computer
- [ ] After that init, the read hook and the activity hook of claude and the activity hook of codex still run on a computer without `oxo` on `PATH`
- [ ] Init from the plugin on a project whose tracked hook files name the binaries leaves these files unchanged, and each hook runs once per tool call
- [ ] Init on a project whose tracked hook files hold absolute paths of an earlier init removes them and keeps the user's other settings and hooks
- [ ] `docs/components.md`, "agent hooks", and `CHANGELOG.md` describe where init writes the hooks
- [ ] `npm run verify` passes
