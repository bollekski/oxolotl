---
type: feature
---
# Nothing release-2 adds binds to one host

## Goal
Everything release-2 adds works through contracts that a further host can fill: a runner reports
its capabilities, a run checks them before it starts and names what is missing with a remedy, and
the views reach their host through a transport. A local runner and browser views (feature
`standalone`) can follow release-2 without rework.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M3 step 1; the rest of M3 comes with `standalone`.
- Outside the two supported terminal environments the CLI falls back to `absentRunner`
  (`src/host/cli/main.ts`).
- Contract tests of the runner: `test/logic/runner-contract.test.ts`.
