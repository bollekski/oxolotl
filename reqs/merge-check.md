---
type: feature
first_delivered: true
---
# # Before a merge oxolotl runs the project's checks on the integrated result

## Goal
Before a merge `oxo` itself runs the project's `verify` commands on the integrated state, the
run's branch together with the current target branch. A failed command stops the merge, and `oxo`
says which one failed and why. The user can trust a merged branch even when its pipeline only
builds.

## Decisions (user, 2026-12-15)
- The checks run without an agent, so they cost no tokens and fit the cheap way to build.
- Deleted in favor of this feature: a check that counts only with evidence outside the builder's
  write access, and a run that freezes all its inputs.

## Context
- Both merges, `oxo run merge` (`src/logic/pipeline/merge.ts`) and the automatic one
  (`src/logic/pipeline/auto-merge.ts`), merge today without running a command.
- The commands come from the checkout the run started from, since a build can edit its own
  settings. The automatic merge already reads its merge setting there. `run advance` still reads
  the pipeline and the settings of a fix round from the run's worktree; it reads them from the
  start checkout too.
- Running the commands on a clean checkout of a revision is also one of the ways `delivery` lists
  for what makes a revision checked.
- Open: what happens in a project without `verify` commands.
