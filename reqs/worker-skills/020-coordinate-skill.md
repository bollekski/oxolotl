---
type: story
blocked_by: [worker-skills/010-step-purposes]
disposition: ready-for-agent
review: required
---
# The coordinator starts the skills mapped to coordinate, deliver and merge

## Goal
The user swaps how a run is coordinated, handed over and merged, for example a coordination skill that reports in a fixed form, a deliver skill that opens a pull request closing the delivered issues, and a merge skill that merges that pull request, without editing oxolotl's coordinator brief.

## Context
- `src/logic/pipeline/coordinator-brief.ts` renders the coordinator's brief; the runner formats skill invocations per agent (`Runner.skillInvocation`). The pipeline names the coordinator's agent. Step briefs already start with a skill invocation when one applies (`src/logic/pipeline/brief.ts`).
- A run's branch is merged by the user through oxolotl (`merge: human`, `src/logic/pipeline/merge.ts`, which refuses while a task works and reports conflicts) or after the last successful `run advance` (`merge: auto`, `src/logic/pipeline/auto-merge.ts`, which refuses uncommitted verdicts). No step opens a pull request; in a GitHub project with `work.close: pr`, `oxo status --to-close` lists the issues a pull request closes.
- Story 010 checks mapped skills against the agents that start them.

Decided with the user on 2026-12-07 (formerly the proposals of stories 030 and 040, merged here):
- `deliver`: the coordinator starts it once after the last item of a run that has its own worktree, with branch, base and the run's item ids. A run without a worktree, or a pipeline with `merge: auto`, does not start it.
- `merge`: with `merge: auto`, the last successful advance does not merge itself but tells the coordinator to start the skill with branch and base; today's refusals stay in front of it. The user's merge through oxolotl stays mechanical.

Feature: `worker-skills`. Fits one session: three purposes of the coordinator, one branch in the advance outcome and one check against the coordinator agents.

## Acceptance criteria
- [ ] With `skills.coordinate` mapped, the coordinator brief of a started run starts with that skill's invocation in the coordinator agent's syntax, followed by today's brief; without it the brief is unchanged
- [ ] With `skills.deliver` mapped, the coordinator brief of a run in its own worktree under `merge: human` tells the coordinator to start that skill after the last item, naming branch, base and the run's item ids; without the mapping, without a worktree or under `merge: auto` the brief has no such instruction
- [ ] The run's end report or the coordinator's last message names whether `deliver` ran and its outcome as the skill reports it
- [ ] With `skills.merge` mapped and `merge: auto`, the last successful advance leaves the branch unmerged and its output tells the coordinator to start the merge skill with branch and base; without the mapping `merge: auto` merges as today
- [ ] The refusal for uncommitted verdicts applies before the merge skill is named
- [ ] `oxo check` checks `coordinate`, `deliver` and `merge` against the coordinator agents of the pipelines, as for step purposes
- [ ] `npm run verify` passes
