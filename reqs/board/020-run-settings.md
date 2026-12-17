---
type: story
blocked_by: [board/010-design]
review: required
built: a90dca7133bba548b872a44029a04a8a2175b0e6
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
  - evidence: test/plugin-worker/project-settings.test.ts checks the initial value and saved choice. test/plugin-ui/editor-head.test.ts and test/herdr-app/settings-view.test.ts check both headers. herdr-app check passed.
- [x] The value holds for this user and project only, and no file of the repository changes
  - evidence: test/host-contracts/user-folders.test.ts verifies persistence across restarts, isolation by home and checkout, and an empty checkout after saving.
- [x] Composing a run opens with the worktree choice of the settings and can change it for one run
  - evidence: test/plugin-ui/compose-model.test.ts checks prefill with worktree off and the start request with each choice. test/plugin-worker/runs.test.ts checks runs.offer.
- [x] `oxo run start` without a worktree flag follows the setting, and a flag for each choice overrides it for one run
  - evidence: test/cli/run-start.test.ts starts in the checkout with the preference off, on a branch with --worktree, and in the checkout with --no-worktree.
- [x] An unreadable or invalid stored value is reported with its place and the next step; no default replaces it silently
  - evidence: test/host-contracts/user-folders.test.ts checks malformed JSON, null, non-boolean text and an unreadable runs.json with repair instructions.
- [x] `npm run verify` passes
  - evidence: npm run verify passed typecheck, lint and all 2048 tests across 151 files.
