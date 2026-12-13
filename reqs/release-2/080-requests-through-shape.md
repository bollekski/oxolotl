---
type: feature
---
# A new request reaches shaping, also after setup

## Goal
A new request to the operator, also long after setup, is shaped into a work item under an
existing parent, with its source, exclusions and acceptance examples. Unresolved items stay in
`needs-info`. A direct change outside tracked work happens only when the user chooses it.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M2 step 5.
- The operator offers direct changes outside tracked work today.
