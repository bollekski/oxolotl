---
type: feature
disposition: ready-for-agent
first_delivered: true
---
# Operator: one agent at the user's side, few operator skills

## Goal
The user has an operator at their side at any time: an agent session that answers questions about how oxolotl works (runs, steps, verdicts, fix rounds, merging, stages, debts, evolution) and about where the project stands (stages, work tree, runs, open decisions), and that carries out setup, configuration and direct changes with them. oxolotl bundles few operator skills, each reading as what it does.

## Context
Decided with the user on 2026-12-07:
- Today an operator is any session the plugin starts with a fixed skill: `setup`, `stage-*`, `create-pipeline` or `override` (`src/host/plugin-worker/project-settings.ts`, `OperatorTarget`). None answers questions about flows or the project's state.
- The bundled skills shrink from 13 to 5: `operator`, `setup`, `stage`, `oxolotl`, `shape`. The seven `stage-*` skills become one skill `stage` with one file per stage; `map-skills` becomes a part of `setup`; `override` and `create-pipeline` become parts of `operator`.
- The model may invoke `operator`, so it helps in every agent session. The plugin gets a button with the oxolotl logo in the editor head that starts it. No draft: the UI is reworked later anyway.
- The cut comes before `worker-skills`, whose last story changes the mapping step of setup.

## Requirements
- One bundled skill `stage` runs every stage without a mapping, started with the stage number; a mapping `stage-<n>` still replaces it.
- `setup` agrees on the skill mapping itself; revising the mapping means starting `setup` again, which changes only what the user changes.
- The skill `operator` answers questions about flows from a bundled concept summary and about the project's state from `oxo` output and run reports, without changing anything. It carries out a direct change or creates a pipeline only when the user asks, and points to `setup` or a stage for setup work.
- `oxo init` removes the copies of skills oxolotl no longer bundles from the agents' skill folders, and the mappings that only name a former bundled default.

Out of scope: a chat panel in the plugin, a form for any operator task.

## State

- `src/data/document-store.markdown/` discovers stage records under the configured `docs` path and resolves decisions across that tree.
- `skills/setup/SKILL.md` records work, documentation and decision preference. `skills/stage/project-records.md` locates stage documents.
- `src/logic/stages/index.ts` derives completion for the six stages. Stage 6 records rule packages and adds principles and gates by size and risk.
- `src/host/cli/agent-instructions.ts` points agents to the recognized North Star and the adopted paths in `rules`.
