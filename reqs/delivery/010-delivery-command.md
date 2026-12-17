---
type: story
pipeline: cheaper
---
# Deliver the project's current version from the terminal

## Goal
A user in the host terminal runs `oxo deliver` and oxolotl starts the project's own delivery
command for the current version of the base branch, keeps the outcome outside the repository,
reports it, and lets the user confirm that the delivered version works.

## Context
The feature `delivery` holds the decisions: delivery belongs to the project, oxolotl only starts
the project's command, keeps its outcome and reports it. Read them before building.

- The project names its delivery command in `.oxolotl/oxolotl.json` under `deliver`, the way it
  names `verify` (`docs/components.md`, section "Project settings";
  `src/data/project-settings.contract/`). The command decides target, strategy and its own checks.
- The command runs in a clean checkout of the head of the base branch, so the revision delivered
  is exactly the committed one. The project's `verify` commands run there first; only when all pass
  does the delivery command start. `merge-check` runs the same commands before a
  merge; whichever is built second reuses the first.
- The record of each delivery (revision, start, end, outcome, address or cause, confirmation)
  lives outside every repository and worktree, so the builder of a run cannot write it. Proposal:
  beside oxolotl's user settings; the builder names the place in `docs/components.md`.
- The command reports the address of the delivered result; the builder defines how (proposal:
  the last line of its standard output) and documents it in `docs/components.md` and
  `docs/cli-json.md`.
- Out of scope: recovery after a lost response of the delivery command.

## Why it fits a session
One settings key, one logic function behind the process and git boundary, one record and one CLI
command with JSON output: about 5–8 files with tests against a fake delivery command.

## Acceptance criteria
- [ ] A project with `"deliver": "<cmd>"` runs `oxo deliver --json`; the command runs once in a clean checkout of the base branch head, and the output names the revision, the outcome `provided` and the address the command reported
- [ ] A delivery command that exits non-zero yields the outcome `failed` with the exit code and the cause, and `oxo deliver` exits 1; nothing reports it as provided
- [ ] A failing `verify` command stops the delivery before the delivery command starts; the output names the command and its cause, and `oxo deliver` exits 1; without any `verify` command, output and record say that nothing was checked
- [ ] Without `deliver` in the settings, `oxo deliver` fails with the settings path and an example of the key, and runs nothing
- [ ] While a delivery of the project runs, a second `oxo deliver` is refused and starts nothing
- [ ] The record of each delivery lies outside every repository and worktree and is listed by `oxo deliver --list --json` (proposal for the flag name), newest first
- [ ] `oxo deliver --confirm <id>` (proposal for the flag name) turns a provided delivery into confirmed with the time; confirming a failed delivery is refused and changes nothing
- [ ] Uncommitted changes in the project's checkout do not reach the delivered version (test)
- [ ] `docs/components.md` and `docs/cli-json.md` describe the key, the command and its output
- [ ] `npm run verify` passes
