---
type: story
blocked_by: [board/010-design]
review: required
built: a90dca7133bba548b872a44029a04a8a2175b0e6
verified: 8908c33921a6b27e66d3f4fba973c7555a2f3c16 review
---
# Setting for working in a worktree

## Goal
The user sets once per project whether runs work in a worktree, instead of choosing at every start.

## Context
- Decisions: feature `board`, "Setting". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`), scenes `settings`, `direct`, `compose` in `board.html`.
- Today composing always opens with the worktree on (`src/host/plugin-ui/runs/compose-model.ts`). User settings so far hold for all projects (`src/host/user-settings.contract/`); this one holds per user and project.
- Fits a session: one value, one section of the settings and one default.

## Acceptance criteria
- [x] Settings shows the value for the project, with worktree on while the user set nothing, in Orca and in the herdr app
  - evidence: test/plugin-worker/project-settings.test.ts: worktree true while nothing is stored, false after saving. test/plugin-ui/editor-head.test.ts: the Runs section of Settings shows the value, saves the switch and takes it back when saving fails. test/herdr-app/settings-view.test.ts: summary of the herdr section; views/settings.js draws the same switch, herdr-app check passed on a fresh copy of the mod.
- [x] The value holds for this user and project only, and no file of the repository changes
  - evidence: test/host-contracts/user-folders.test.ts: the value survives a restart, stays apart per user and project, holds for every worktree of the project, and git status stays empty after saving.
- [x] Composing a run opens with the worktree choice of the settings and can change it for one run
  - evidence: test/plugin-ui/compose-model.test.ts: prefill takes the setting, followSetting keeps a choice made for this run. test/plugin-ui/runs-page.test.ts: an unfinished run opens with a setting changed since. test/plugin-worker/runs.test.ts: runs.offer carries the setting. Both hosts pass it to prefill.
- [x] `oxo run start` without a worktree flag follows the setting, and a flag for each choice overrides it for one run
  - evidence: test/cli/run-start.test.ts: with the setting off it starts on main without a flag and on run/010-ready with --worktree; --no-worktree works in the checkout with the setting unset; both flags at once exit 2.
- [x] An unreadable or invalid stored value is reported with its place and the next step; no default replaces it silently
  - evidence: test/host-contracts/user-folders.test.ts: malformed JSON, null, a text value and an unreadable runs.json are refused with the file and the repair; a failed save names file and next step (user-settings.json/index.ts, saveWorktree).
- [x] `npm run verify` passes
  - evidence: npm run verify on 94fa273: typecheck and lint pass, 2056 tests in 151 files pass.
