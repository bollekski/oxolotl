---
type: story
review: required
built: 4b3d32b6129b39db7f46f640aba71a064217a10b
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
  - evidence: test/cli/edit.test.ts and test/cli/github.test.ts round-trip pipeline on stories, bugs, todos and debts through both stores.
- [x] `oxo show --json` names the item's pipeline
  - evidence: Both CLI round-trip suites assert show --json returns the stored pipeline and omits it after unset.
- [x] `oxo run start` without `--pipeline` uses the item's pipeline, and `default` when it names none
  - evidence: test/cli/run-start.test.ts starts quick from 010-ready and checks default in the existing run-start.json snapshot.
- [x] `--pipeline` overrides the items' pipelines for that run and leaves the items unchanged
  - evidence: test/cli/run-start.test.ts starts a mixed group with --pipeline default and checks both files in the run checkout.
- [x] A start of several items with different pipelines and without `--pipeline` is refused, names the pipelines and asks for `--pipeline`
  - evidence: test/cli/run-start.test.ts checks exit 1, quick, default and --pipeline for a mixed group.
- [x] `oxo check` reports an item whose pipeline does not exist, and a start of that item is refused with the same cause
  - evidence: test/cli/edit.test.ts checks unknown-item-pipeline and the item id for all four types. test/cli/run-start.test.ts checks the missing pipeline name and exit 1.
- [x] The domain model, the skill `oxolotl` and `docs/cli-json.md` describe the fact
  - evidence: docs/domain-model.md, skills/oxolotl/SKILL.md and docs/cli-json.md describe selection, fallback and override.
- [x] `npm run verify` passes
  - evidence: npm run verify passed typecheck, lint and all 2,067 tests in 151 files.
