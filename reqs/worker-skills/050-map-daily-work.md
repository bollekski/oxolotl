---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill, operator/010-stage-and-setup-skills]
disposition: ready-for-agent
review: required
built: 8695b547078e5a6121ec1cf2865a2a713c413903
verified: e2f12bd6a4362bf6a38ba9696cd21a9cb5f2ce04 review
---
# Setup maps the skills of the daily work

## Goal
Setup asks the user only about the skills that do the daily work of a run, and the user sees for each one which step or role starts it and with which agent.

## Context
After `operator/010-stage-and-setup-skills` the mapping procedure is a part of `skills/setup/` (formerly `skills/map-skills/SKILL.md`) and today proposes every purpose, stages included. The stage and shaping purposes run on oxolotl's bundled skills (`stage`, `shape`) without a mapping.

Feature: `worker-skills`. Fits one session: the mapping part of setup and the docs.

## Acceptance criteria
- [x] Setup's mapping proposes `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and `merge`, each with the steps or role that start it in this project's pipelines and their agents; a purpose no pipeline starts is shown as unused
  - evidence: skills/setup/skill-mapping.md step 1 lists one row each for story, bug, fix, verify, review, coordinate, deliver and merge, derives them from steps, fix.step and the coordinator as purposesStartedBy and start.ts do, names the agents and marks rows no pipeline starts as unused.
- [x] Setup offers the stage and shaping purposes only when the user asks, naming the bundled default
  - evidence: skills/setup/skill-mapping.md step 3 includes stage and shaping choices only on request and names the bundled `stage <n>` and `shape`.
- [x] After a confirmed mapping, `oxo check` reports no missing skill for the confirmed entries; setup tells the user to resolve an error it reports before ending
  - evidence: skills/setup/SKILL.md step 5 and the mapping-only rerun run `oxo check --json`, tell the user to resolve each error or missing or non-invocable skill and repeat until the confirmed entries pass; checkSettings in src/host/cli/main.ts reports run-skill-missing for every mapped run and coordinator purpose. `oxo check --json` on this project: no findings.
- [x] `README.md`, `docs/terminal.md` and `docs/domain-model.md` describe the mapping as the choice of the daily-work skills
  - evidence: README.md First run step 2, docs/terminal.md setup paragraph and docs/domain-model.md ProjectContext describe `skills` as the choice of daily-work skills.
- [x] `npm run verify` passes
  - evidence: npm run verify passed after the review commit: build, typecheck, biome lint, 1337 tests in 98 files.
