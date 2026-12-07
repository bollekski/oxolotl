# Run report of worker-skills/020-coordinate-skill

<!-- end-report:start -->
## End report

The coordinator starts the skills mapped to coordinate, deliver and merge

- Run: run_085172981942
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] With `skills.coordinate` mapped, the coordinator brief of a started run starts with that skill's invocation in the coordinator agent's syntax, followed by today's brief; without it the brief is unchanged
  - evidence: test/logic/run-start.test.ts "the skills the coordinator starts": starts the brief with the coordinate invocation, unchanged without mapping; src/logic/pipeline/coordinator-brief.ts coordinatorBriefOf
- [x] With `skills.deliver` mapped, the coordinator brief of a run in its own worktree under `merge: human` tells the coordinator to start that skill after the last item, naming branch, base and the run's item ids; without the mapping, without a worktree or under `merge: auto` the brief has no such instruction
  - evidence: test/logic/run-start.test.ts "tells the coordinator to deliver after the last item": mapped worktree merge human with branch, base, item ids; none unmapped, without worktree, under merge auto; src/logic/pipeline/start.ts coordinatorSkillsOf
- [x] The run's end report or the coordinator's last message names whether `deliver` ran and its outcome as the skill reports it
  - evidence: coordinator-brief.ts deliverInstructions: the coordinator's last message names whether the deliver skill ran and its outcome as the skill reports it; asserted in test/logic/run-start.test.ts deliver case
- [x] With `skills.merge` mapped and `merge: auto`, the last successful advance leaves the branch unmerged and its output tells the coordinator to start the merge skill with branch and base; without the mapping `merge: auto` merges as today
  - evidence: test/logic/run-merge-gate.test.ts: mapped merge skill leaves branch unmerged with branch and base; unmapped merge auto merges; mapping read from the start checkout (5b94fec); test/cli/run-advance-lines.test.ts text output
- [x] The refusal for uncommitted verdicts applies before the merge skill is named
  - evidence: test/logic/run-merge-gate.test.ts "refuses to merge a verdict that exists only in the working tree" with skills {} and {merge: land}; auto-merge.ts refuses before naming the skill
- [x] `oxo check` checks `coordinate`, `deliver` and `merge` against the coordinator agents of the pipelines, as for step purposes
  - evidence: test/cli/check.test.ts "checks the coordinator's skills against the pipeline's coordinator agent" and the not-invocable deliver case; src/host/cli/init.ts agentsByStartedPurpose
- [x] `npm run verify` passes
  - evidence: npm run verify passed at 5b94fec: 98 files, 1337 tests, typecheck and biome clean

### Changed tests

The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.

### Tasks

- task_63443e2fccbb worker-skills/020-coordinate-skill claude-build (completed) | Step: claude-build | Role: build | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 102 tokens | Output: 37666 tokens | Cache: 5256423 tokens | Cost: 2.9124701 USD | Duration: 552774 ms | User messages: 0
- task_97811f13dd25 worker-skills/020-coordinate-skill review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 28 tokens | Output: 8517 tokens | Cache: 771910 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 326651 ms | User messages: 0
<!-- end-report:end -->
