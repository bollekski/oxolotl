---
type: story
blocked_by: [board/010-design]
---
# Settings for worktree and number of runs at once

## Goal
The user sets once per project whether runs work in a worktree and how many work at once, instead of choosing at every start.

## Context
- Decisions: feature `board`, "Settings". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`), scenes `settings`, `direct`, `compose` in `board.html`.
- Today composing always opens with the worktree on (`src/host/plugin-ui/runs/compose-model.ts`). User settings so far hold for all projects (`src/host/user-settings.contract/`); these two hold per user and project.
- The limit is stored and shown here; `board/050-queue` enforces it.
- Fits a session: two values, one section of the settings and one default.

## Acceptance criteria
- [ ] Settings shows both values for the project, with worktree on and 3 runs while the user set nothing, in Orca and in the herdr app
- [ ] With the worktree off, the number of runs shows 1 and cannot be changed
- [ ] The values hold for this user and project only, and no file of the repository changes
- [ ] Composing a run opens with the worktree choice of the settings and can change it for one run
- [ ] `oxo run start` without a worktree flag follows the setting, and a flag for each choice overrides it for one run
- [ ] An unreadable or invalid stored value is reported with its place and the next step; no default replaces it silently
- [ ] `npm run verify` passes
