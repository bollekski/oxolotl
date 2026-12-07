---
type: story
blocked_by: [evolution/080-level-3]
review: required
disposition: wontfix
---
# A step declares what it may write, and the runner enforces it

## Goal
An unattended coach cannot touch its measure: a step file declares `writes: none` or the globs
its agent may write, and the runner enforces it.

## Context
Concept: `docs/evolution.md` (Rights). Waits for level 3 (`evolution/080-level-3`), the first
coach that runs unattended. Finding of 2026-12-04 in `docs/orca-facts.md` ("Rights of a started
agent"): the first runner enforces globs for no agent and `writes: none` only for some. Measure
again before building.

## Decision
Dropped with the user on 2026-12-07 after measuring again: the first runner passes no rights to
the agents it starts, claude holds globs only without a shell, codex holds folders, and the coach
needs the shell. A runtime limit would tie the coach to one agent, a diff check to a branch or
worktree. The coach's brief draws the line; the candidate gate and the history lines stay the
check. See `docs/evolution.md` (Rights).

## Acceptance criteria
- [x] The rights the first runner can enforce per agent are measured again and recorded with version and date in its facts file
  - evidence: docs/orca-facts.md, Rights of a started agent: measured again 2026-12-07 with Orca 1.4.292, claude 2.1.337, codex 0.174.0
- [x] A step file accepts `writes: none` or a list of globs; `oxo check` reports another value
  - n/a: dropped 2026-12-07 with the user, see Decision
- [x] The runner starts a step with the rights its `writes` declares, and refuses a step whose `writes` its agent cannot enforce, naming the step, the agent and the next step
  - n/a: dropped 2026-12-07 with the user, see Decision
- [x] At level 3 the coach runs with writes limited to `.oxolotl/evolution/` and the live step it promotes
  - n/a: dropped 2026-12-07 with the user, see Decision
- [x] `oxo check` and `npm run verify` pass
  - n/a: nothing built; oxo check passes on the decision commit
