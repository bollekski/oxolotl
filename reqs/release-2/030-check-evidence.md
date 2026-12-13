---
type: feature
---
# A required check counts only with evidence from the build it judges

## Goal
A required check counts only with evidence bound to the build: the command ran on that build,
its result and a reference to its output are kept, and the verdict comes from the assigned
verifier, never from the builder. A check that could not run stays unresolved. Evidence, a
justified exception and a human override stay distinguishable.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M1 step 3 and risk 3.
- Briefs insert commands as text (`src/logic/pipeline/brief.ts`); the verdict command accepts a
  name and a valid hash (`src/host/cli/mark.ts`); automatic merge
  (`src/logic/pipeline/auto-merge.ts`) has no evidence per command, verifier identity or exact
  code under review. Manual merge checks differently (`src/logic/pipeline/merge.ts`).
- Epic decision: evidence lies outside the builder's write authority.
- Manual records from earlier runs stay as historical facts.
