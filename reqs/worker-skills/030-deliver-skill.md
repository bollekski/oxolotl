---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill]
disposition: ready-for-agent
---
# A run hands over its branch with the skill mapped to deliver

## Goal
At the end of a run on its own branch, the skill mapped to `deliver` hands the branch over, for example by opening a pull request that closes the delivered issues, so the user reviews and merges it where the team works.

## Context
Today a run's branch is merged by the user through oxolotl or automatically (`merge: auto`); no step opens a pull request. In a GitHub project with `work.close: pr`, `oxo status --to-close` lists the issues a pull request closes, and the `oxolotl` skill tells the agent to put one `Closes #<n>` line per id.

Proposal, to confirm with the user before building: the coordinator starts `deliver` once after the last item of a run that has a worktree, with branch, base and item ids, and shows the skill's result to the user. A run without a worktree, or a pipeline with `merge: auto`, does not start it.

Feature: `worker-skills`. Fits one session: one coordinator instruction and its check.

## Acceptance criteria
- [ ] With `skills.deliver` mapped, the coordinator brief of a run in its own worktree tells the coordinator to start that skill after the last item, naming branch, base and the run's item ids
- [ ] Without `skills.deliver`, or for a run without a worktree, the brief contains no such instruction
- [ ] The run's end report or the coordinator's last message names whether `deliver` ran and its outcome as the skill reports it
- [ ] `oxo check` checks the `deliver` skill against the coordinator agents
- [ ] `npm run verify` passes
