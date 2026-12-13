---
type: feature
---
# A new user knows what to install and what each entry point can do

## Goal
A new user can tell what must be installed, what leaves the machine, which actions wait for
them and where the result appears. One small reference project shows the journey end to end with
one satisfiable request and one impossible criterion, as a repeatable case for every release.

## Context
Source: `docs/software-factory-roadmap.md` (proposal of 2026-12-13), M0.
- `README.md` still names the skill `create-pipeline`; the operator does that now.
- Reuse the real-run cases of `test/e2e/README.md`: fakes for repeatable checks, separately
  approved runs with real agents for release evidence.
- A waived installation check stays visible.
