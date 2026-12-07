---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill, operator/010-stage-and-setup-skills]
disposition: ready-for-agent
review: required
---
# Setup maps the skills of the daily work

## Goal
Setup asks the user only about the skills that do the daily work of a run, and the user sees for each one which step or role starts it and with which agent.

## Context
After `operator/010-stage-and-setup-skills` the mapping procedure is a part of `skills/setup/` (formerly `skills/map-skills/SKILL.md`) and today proposes every purpose, stages included. The stage and shaping purposes run on oxolotl's bundled skills (`stage`, `shape`) without a mapping.

Feature: `worker-skills`. Fits one session: the mapping part of setup and the docs.

## Acceptance criteria
- [ ] Setup's mapping proposes `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and `merge`, each with the steps or role that start it in this project's pipelines and their agents; a purpose no pipeline starts is shown as unused
- [ ] Setup offers the stage and shaping purposes only when the user asks, naming the bundled default
- [ ] After a confirmed mapping, `oxo check` reports no missing skill for the confirmed entries; setup tells the user to resolve an error it reports before ending
- [ ] `README.md`, `docs/terminal.md` and `docs/domain-model.md` describe the mapping as the choice of the daily-work skills
- [ ] `npm run verify` passes
