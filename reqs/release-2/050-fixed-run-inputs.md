---
type: feature
---
# A run keeps the inputs it started with

## Goal
A run keeps what it started from: item text and criteria, base revision, references, rules,
checks, skills and pipeline with the run's own choices. Fix rounds use the same inputs, and an
edited pipeline does not change a run already going. When the required behavior of an item
changes during its run, the item pauses for the user.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M1 step 2 and risk 4.
- Fixes reload context and steps today.
- This is part of the run record, not a new concept for the user.
