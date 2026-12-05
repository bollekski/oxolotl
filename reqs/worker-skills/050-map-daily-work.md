---
type: story
blocked_by: [worker-skills/010-step-purposes, worker-skills/020-coordinate-skill, worker-skills/030-deliver-skill, worker-skills/040-merge-skill]
disposition: ready-for-agent
---
# Setup maps the skills of the daily work

## Goal
Setup asks the user only about the skills that do the daily work of a run, and the user sees for each one which step or role starts it and with which agent.

## Context
`skills/map-skills/SKILL.md` today proposes every purpose, stages included. After the review of 2026-12-05 the stage and shaping purposes run on oxolotl's bundled skills without a mapping. `skills/setup/SKILL.md` calls map-skills during setup.

Feature: `worker-skills`. Fits one session: two skill files and the docs.

## Acceptance criteria
- [ ] `map-skills` proposes `story`, `bug`, `fix`, `verify`, `review`, `coordinate`, `deliver` and `merge`, each with the steps or role that start it in this project's pipelines and their agents; a purpose no pipeline starts is shown as unused
- [ ] `map-skills` offers the stage and shaping purposes only when the user asks, naming the bundled default
- [ ] After a confirmed mapping, `oxo check` reports no missing skill for the confirmed entries; the skill tells the user to resolve an error it reports before ending
- [ ] `README.md`, `docs/terminal.md` and `docs/domain-model.md` describe the mapping as the choice of the daily-work skills
- [ ] `npm run verify` passes
