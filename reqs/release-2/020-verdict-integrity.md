---
type: feature
---
# Every review keeps its verdict, and no completion order hides an objection

## Goal
Each review of a build keeps its own verdict and findings. The item's result is derived from all
of them: a negative review survives a positive one in either completion order, and after a fix
every required review checks again.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M1 step 4 and risk 2.
- The local work store replaces the item's previous verdict (`src/data/work-store.markdown/`).
- `src/logic/pipeline/advance.ts` waits for the tasks, then reads the item; only the last verify
  step repeats after a fix (`src/logic/pipeline/plan.ts`).
- Open: how several verdicts live on one item without a new concept for the user.
- Automatic merge stays off for review combinations whose result is not yet order-independent.
