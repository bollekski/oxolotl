---
type: feature
---
# Before a merge oxolotl checks the whole change

## Goal
Before a merge oxolotl checks the whole change from the run's base to the branch: tests changed
in any build commit, rule and pipeline files, and the integrated result when the target branch
moved. A report commit does not erase valid proof. A failed test in the integrated branch stops
the merge even when both branches passed alone.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M1 step 5 and risk 4.
- `src/logic/pipeline/changed-tests.ts` compares only the parent of `built` with `built` and
  misses earlier commits of a multi-commit build.
- A reviewer commits evidence before recording the verdict, so comparing two commit strings for
  equality rejects valid proof.
