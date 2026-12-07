---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill, operator/010-stage-and-setup-skills]
disposition: ready-for-agent
review: required
built: 8695b547078e5a6121ec1cf2865a2a713c413903
---
# Setup maps the skills of the daily work

## Goal
Setup asks the user only about the skills that do the daily work of a run, and the user sees for each one which step or role starts it and with which agent.

## Context
After `operator/010-stage-and-setup-skills` the mapping procedure is a part of `skills/setup/` (formerly `skills/map-skills/SKILL.md`) and today proposes every purpose, stages included. The stage and shaping purposes run on oxolotl's bundled skills (`stage`, `shape`) without a mapping.

Feature: `worker-skills`. Fits one session: the mapping part of setup and the docs.

## Acceptance criteria
- [x] Setup's mapping proposes `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and `merge`, each with the steps or role that start it in this project's pipelines and their agents; a purpose no pipeline starts is shown as unused
  - evidence: skills/setup/skill-mapping.md derives all eight proposal rows from pipeline steps, fix steps, coordinator agents and merge settings, marking unused rows.
- [x] Setup offers the stage and shaping purposes only when the user asks, naming the bundled default
  - evidence: skills/setup/skill-mapping.md includes stage and shaping choices on request and names the bundled stage and shape defaults.
- [x] After a confirmed mapping, `oxo check` reports no missing skill for the confirmed entries; setup tells the user to resolve an error it reports before ending
  - evidence: skills/setup/SKILL.md requires check findings to be resolved after confirmation, including on a mapping-only rerun. Project check returned an empty findings list.
- [x] `README.md`, `docs/terminal.md` and `docs/domain-model.md` describe the mapping as the choice of the daily-work skills
  - evidence: README.md First run, docs/terminal.md and docs/domain-model.md ProjectContext explain daily-work skill choices.
- [x] `npm run verify` passes
  - evidence: npm run verify passed: editor build, typecheck, lint and all 1337 tests in 98 files.
