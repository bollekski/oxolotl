---
type: feature
disposition: ready-for-agent
first_delivered: true
---
# Skill mapping for the daily work of a run

## Goal
The user decides which installed skill does each part of a run's daily work: how an item is built, how a bug is diagnosed, how a build is checked and reviewed, how findings are fixed, how a run is coordinated, how its branch is handed over as a pull request and how it is merged. oxolotl's own operator skills (stages, shaping) work without any mapping, so setup asks only about the daily work.

## Context
Today (`src/data/project-settings.contract/index.ts`, `skillPurposes`) the mapping covers `raw-epic`, `raw-feature`, `cut`, `story`, `bug`, `verify`, `fix` and `stage-1` to `stage-7`.

- A step's brief starts with one skill (`src/logic/pipeline/brief.ts`): a verify step uses `skills.verify`, every other step the item's effective skill (`story` or `bug`, or the item's `skill`). A fix step therefore never uses `skills.fix`.
- A review is a verify step with another brief (`.oxolotl/steps/review.md`); it cannot use a skill other than the one of `verify`.
- The coordinator brief (`src/logic/pipeline/coordinator-brief.ts`) starts with no skill.
- A run's branch is merged mechanically: by the user through oxolotl (`merge: human`, `src/logic/pipeline/merge.ts`) or after the last successful advance (`merge: auto`, `src/logic/pipeline/auto-merge.ts`). No step opens a pull request; a GitHub project with `work.close: pr` only lists the issues a pull request closes (`oxo status --to-close`).
- `oxo check` warns when a run purpose maps to a skill closed to model invocation (`src/host/project-skills/locked.ts`), for every agent of the pipelines alike.

Decided with the user on 2026-12-05:
- The mapping exists to swap the skills of the daily work: build, check, review, pull requests, merging, coordination. The stage and shaping skills are oxolotl's own and are no longer offered for mapping; an explicit entry still overrides them.
- The fixed skillset adapters and `oxo init --skillset` are gone (working tree of the review of 2026-12-05). That change also makes the bundled skills the defaults of the stage and shaping purposes, which this feature builds on.

## Requirements
- A step names the purpose whose skill it starts. Without one it keeps today's choice by kind, except that a fix step uses `fix`.
- New purposes: `review`, `coordinate`, `deliver` (hand over a run's branch, such as opening a pull request) and `merge` (integrate a run's branch).
- An item's own `skill` keeps overriding the mapping for the steps that build it (build and fix).
- A purpose without a mapping keeps today's behaviour: a brief without a skill, the coordinator without a skill, the mechanical merge.
- Every mapped skill a run starts is checked by `oxo check` against the agents that will start it: missing for that agent or closed to model invocation is a warning.
- Setup's mapping proposes the daily-work purposes only and offers the operator purposes on request.

Out of scope: per-agent skill names for one purpose (one name per purpose stays; `check` reports an agent that lacks it), skills for single agent sessions.

## Decided with the user on 2026-12-07
- `deliver` runs at the end of a run that worked on its own worktree under `merge: human`, started by the coordinator with the branch, base and items. `merge` replaces the mechanical merge of `merge: auto`; with `merge: human` the user's merge through oxolotl stays mechanical.
- The stories for `coordinate`, `deliver` and `merge` are one story (020), as each is small.
- The mapping procedure lives in `setup` after `operator/010-stage-and-setup-skills`; story 050 waits for it.
