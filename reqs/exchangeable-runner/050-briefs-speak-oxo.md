---
type: story
blocked_by: [exchangeable-runner/040-facade-contract-orca]
review: required
---
# Coordinator and worker briefs name only oxo commands

## Goal
A run on Orca works end to end while its coordinator and workers call only `oxo`, so the same
briefs work on every runner.

## Context
- `src/logic/pipeline/coordinator-brief.ts` and `brief.ts` write the briefs; today the
  coordinator relies on Orca's orchestration commands and inbox notices.
- Story 040 gives the commands; story 010 says whether a protocol section beats Orca's preamble.
- Design: deliberately without design (no visible change).

## Acceptance criteria
- [ ] The coordinator brief tells how to list ready tasks, start them, wait and advance with the `oxo run` commands only; a test of the brief finds no runner command in it
- [ ] Every worker brief ends with the `oxo run` command that finishes its task, and the question command
- [ ] A real run on Orca of one story with build and verify (default pipeline) reaches its end report; the evidence names the run id and the commands the coordinator called
- [ ] Map badges and usage of that run show as before
