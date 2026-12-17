---
type: story
blocked_by: [board/010-design]
review: required
---
# Setting for working in a worktree

## Goal
The user sets once per project whether runs work in a worktree, instead of choosing at every start.

## Context
- Decisions: feature `board`, "Setting". Design: `docs/designs/board/` (`view.html`, `board.js`, `board.css`), scenes `settings`, `direct`, `compose` in `board.html`.
- Today composing always opens with the worktree on (`src/host/plugin-ui/runs/compose-model.ts`). User settings so far hold for all projects (`src/host/user-settings.contract/`); this one holds per user and project.
- Fits a session: one value, one section of the settings and one default.

## Acceptance criteria
- [ ] Settings shows the value for the project, with worktree on while the user set nothing, in Orca and in the herdr app
- [ ] The value holds for this user and project only, and no file of the repository changes
- [ ] Composing a run opens with the worktree choice of the settings and can change it for one run
- [ ] `oxo run start` without a worktree flag follows the setting, and a flag for each choice overrides it for one run
- [ ] An unreadable or invalid stored value is reported with its place and the next step; no default replaces it silently
- [ ] `npm run verify` passes
