---
type: story
blocked_by: [exchangeable-runner/010-spike-runner-facts]
---
# Record the run facade decision

## Goal
A reader of `docs/` finds why coordinator and workers speak only to `oxo`, and when oxolotl keeps
a run's task graph itself.

## Context
- `.claude/rules/adr.md`: the decision is hard to reverse, surprising and a trade-off (feature
  spec "Decisions"), so it gets an ADR.
- ADR-0006 and ADR-0012 name Orca's coordinator as carrier of every run; their mechanism changes,
  ADR-0012's decision after verify stays.
- Target picture: `docs/architecture/exchangeable-runner.svg`.
- Docs only, no code.

## Acceptance criteria
- [ ] `docs/adr/0013-run-facade.md` records the decision with the options A (oxolotl coordinates, no coordinator agent), B (each adapter coordinates) and C with facade (chosen) and their reasons, without a product name outside the adapter examples
- [ ] ADR-0006 and ADR-0012 carry a line naming what ADR-0013 supersedes, and keep their numbers
- [ ] `docs/domain-model.md` defines task graph, worker and run facade as terms; `test/architecture/neutrality.test.ts` passes
- [ ] `docs/components.md` shows the target components of the feature: run facade in the runner contract, shared task graph with its run store, agent catalog, session observation, `runner.orca`, `runner.herdr`, and links `docs/architecture/exchangeable-runner.svg`
