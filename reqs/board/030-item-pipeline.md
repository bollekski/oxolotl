---
type: story
review: required
---
# A work item can name its pipeline

## Goal
The user decides ahead of the start, per story, bug, todo or debt, which pipeline works it, and so which agents build it and whether someone reviews it.

## Context
- Decisions: feature `board`, "Pipeline per item". The fact sits beside `skill` in `docs/domain-model.md`, "Work items", and travels with the item, so a team shares it.
- Today `oxo run start` takes `--pipeline` or `default`.
- Fits a session: one fact through both work stores, the CLI and the start. No UI.

## Acceptance criteria
- [ ] `oxo set <id> pipeline <name>` and `oxo unset <id> pipeline` work for stories, bugs, todos and debts, in the local store and with GitHub issues
- [ ] `oxo show --json` names the item's pipeline
- [ ] `oxo run start` without `--pipeline` uses the item's pipeline, and `default` when it names none
- [ ] `--pipeline` overrides the items' pipelines for that run and leaves the items unchanged
- [ ] A start of several items with different pipelines and without `--pipeline` is refused, names the pipelines and asks for `--pipeline`
- [ ] `oxo check` reports an item whose pipeline does not exist, and a start of that item is refused with the same cause
- [ ] The domain model, the skill `oxolotl` and `docs/cli-json.md` describe the fact
- [ ] `npm run verify` passes
