# Run report of board/030-item-pipeline

<!-- end-report:start -->
## End report

A work item can name its pipeline

- Run: run_7b2c4d197eeb
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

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

### Worker points

- choice (build): Omit pipeline from show when the item has no stored name. — This follows the skill field and distinguishes an explicit default from an unset field.
- choice (build): Resolve stored names at check and start time, allowing set to store a name before its pipeline exists. — Teams can share the item and add the pipeline separately. Check identifies the affected record, and an explicit run override can use an existing pipeline.
- choice (review): oxo check reports an unknown item pipeline in a check of its own, right after the work tree findings — Inside the settings check it vanished when the settings version was unsupported, and it stood in an order the docs did not describe
- choice (review): A start with --parallel is refused too when the items name different pipelines — The criterion asks for one choice per start and makes no exception for parallel groups

### Changed tests

- test/cli/edit.test.ts: changed, 0 lines removed, 22 added
- test/cli/github.test.ts: changed, 0 lines removed, 13 added
- test/cli/run-start.test.ts: changed, 0 lines removed, 52 added

### Tasks

- task_e4853355b1e0 board/030-item-pipeline build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 78831 tokens | Output: 10530 tokens | Cache read: 3245181 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 682069 ms | User messages: 0
- task_9325af7e25f1 board/030-item-pipeline review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 26 tokens | Output: 12336 tokens | Cache read: 1007030 tokens | Cache write: 123948 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 416652 ms | User messages: 0
<!-- end-report:end -->
