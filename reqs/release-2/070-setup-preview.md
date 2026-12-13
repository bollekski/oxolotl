---
type: feature
---
# Setup ends with an example of what a run will do

## Goal
Setup ends with one reviewable example of what a run will do in this project: who builds and
who checks, which skills, rules and commands apply and where the result goes. Missing
prerequisites, such as a skill that is not installed, a required check without a command or a
capability the runner lacks, are named before the first run.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M2 step 4 and risk 6.
- Stage status looks only for records (`src/logic/stages/`); a project that passes `oxo check`
  may have no checks at all.
- Configuring agents and creating a pipeline are separate conversations today.
