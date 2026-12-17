---
type: story
review: required
built: 4b3d32b6129b39db7f46f640aba71a064217a10b
verified: 1a5176088aad900a6bda696547cfaea5b8b22fdb review
---
# A work item can name its pipeline

## Goal
The user decides ahead of the start, per story, bug, todo or debt, which pipeline works it, and so which agents build it and whether someone reviews it.

## Context
- Decisions: feature `board`, "Pipeline per item". The fact sits beside `skill` in `docs/domain-model.md`, "Work items", and travels with the item, so a team shares it.
- Today `oxo run start` takes `--pipeline` or `default`.
- Fits a session: one fact through both work stores, the CLI and the start. No UI.

## Acceptance criteria
- [x] `oxo set <id> pipeline <name>` and `oxo unset <id> pipeline` work for stories, bugs, todos and debts, in the local store and with GitHub issues
  - evidence: test/cli/edit.test.ts (local store) and test/cli/github.test.ts (GitHub issues): set and unset round-trip for a story, bug, todo and debt.
- [x] `oxo show --json` names the item's pipeline
  - evidence: test/cli/edit.test.ts and test/cli/github.test.ts: show --json carries pipeline after set and lacks it after unset; field listed in docs/cli-json.md.
- [x] `oxo run start` without `--pipeline` uses the item's pipeline, and `default` when it names none
  - evidence: test/cli/run-start.test.ts: 010-ready with pipeline quick starts quick without a flag; the run start snapshot of an item without one shows default.
- [x] `--pipeline` overrides the items' pipelines for that run and leaves the items unchanged
  - evidence: test/cli/run-start.test.ts: a mixed group starts with --pipeline default, and both item files in the run's checkout keep their facts.
- [x] A start of several items with different pipelines and without `--pipeline` is refused, names the pipelines and asks for `--pipeline`
  - evidence: test/cli/run-start.test.ts: the mixed start exits 1 and stderr names quick, default and --pipeline.
- [x] `oxo check` reports an item whose pipeline does not exist, and a start of that item is refused with the same cause
  - evidence: test/cli/edit.test.ts: check reports unknown-item-pipeline for all four types; test/cli/check.test.ts: order by id, also with an unsupported settings version; test/cli/run-start.test.ts: the start exits 1 with No pipeline "missing".
- [x] The domain model, the skill `oxolotl` and `docs/cli-json.md` describe the fact
  - evidence: docs/domain-model.md (Work items), skills/oxolotl/SKILL.md (Stored facts) and docs/cli-json.md (check, show, set, run start) describe fact, fallback and override.
- [x] `npm run verify` passes
  - evidence: npm run verify on f7fbafa: typecheck and lint pass, 2068 tests in 151 files pass.
