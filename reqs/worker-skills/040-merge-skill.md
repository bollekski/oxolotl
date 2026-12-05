---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill]
disposition: ready-for-agent
---
# A run's automatic merge uses the skill mapped to merge

## Goal
A pipeline with `merge: auto` integrates its branch the way the team does, for example by merging the pull request or rebasing first, through the skill mapped to `merge`.

## Context
`src/logic/pipeline/auto-merge.ts` merges the branch mechanically after the last successful `run advance`, refusing uncommitted verdicts; `src/logic/pipeline/merge.ts` serves the user's merge through oxolotl, which refuses while a task works and reports conflicts.

Proposal, to confirm with the user before building: with `skills.merge` mapped, the last successful advance of a `merge: auto` run does not merge itself but tells the coordinator to start that skill with branch and base; the refusals of today (uncommitted verdicts, working tasks) stay in front of it. The user's merge through oxolotl stays mechanical.

Feature: `worker-skills`. Fits one session: one branch in the advance outcome and the coordinator brief.

## Acceptance criteria
- [ ] With `skills.merge` mapped and `merge: auto`, the last successful advance leaves the branch unmerged and its output tells the coordinator to start the merge skill with branch and base
- [ ] Without `skills.merge`, `merge: auto` merges as today
- [ ] The refusal for uncommitted verdicts applies before the merge skill is named
- [ ] `oxo check` checks the `merge` skill against the coordinator agents
- [ ] `npm run verify` passes
