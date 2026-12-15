# Run report of run-questions/020-record-worker-points

<!-- end-report:start -->
## End report

The user sees in the run which points a worker decided or left to them

- Run: run_176985caa327
- Ended by: run advance: done
- Fix rounds: 0 of 0

### Criteria

- [x] A worker records a choice and an action through `oxo`; each is read back as JSON with kind, text, reason, item, step and run, also after the worker's session ended
  - evidence: test/cli/run-tasks.test.ts records both kinds and reads them by run as JSON with all six fields after the worker left; the runners report only the task a session still holds, so step and run are right for a reused session.
- [x] A point without a reason or with an unknown kind is refused with exit 2, a message that names the allowed kinds, and no record
  - evidence: test/cli/run-tasks.test.ts refuses a missing reason, a blank reason and an unknown kind with exit 2 and unchanged records; checked by hand too: the usage names choice|action.
- [x] The brief of every build, fix and verify task of a run tells the worker to record each choice it took and each action it leaves to the user before it finishes the task, and to keep explanations in its result
  - evidence: test/logic/run-start.test.ts checks the line for build, verify and fix; taskReport in src/logic/pipeline/brief-texts.ts puts it before the finish command.
- [x] The end report of the item lists its points with kind, text, reason and step, and says so when there are none
  - evidence: src/logic/pipeline/end-report.ts writes the section Worker points; test/cli/run-start.test.ts checks an entry, test/cli/run.test.ts the empty section.
- [x] The tab Runs shows the points of the chosen run with kind, text, reason, item and step, in English and German, also after the run ended; a run without points shows that it has none, and a failed read shows its error there
  - evidence: test/plugin-ui/runs-page.test.ts checks an ended run in English and German, the empty state and the failed read; test/plugin-worker/runs.test.ts reads the points without a live runner. Not looked at in the running editor.
- [x] A run with a recorded point reaches its end and its merge without waiting for an answer
  - evidence: test/cli/run-start.test.ts records an action, finishes the item and merges the branch without an answer.
- [x] `docs/cli-json.md` and `docs/domain-model.md` describe the command and the record
  - evidence: docs/cli-json.md, run point and run points; docs/domain-model.md, Worker points under Runs.
- [x] `npm run verify` passes
  - evidence: npm run verify in the review: exit 0, 1,863 tests in 144 files passed.

### Worker points

(none)

### Changed tests

- test/cli/run-start.test.ts: changed, 2 lines removed, 33 added
- test/cli/run-tasks.test.ts: changed, 0 lines removed, 54 added
- test/cli/run.test.ts: changed, 0 lines removed, 1 added
- test/logic/run-start.test.ts: changed, 0 lines removed, 3 added
- test/logic/session.test.ts: changed, 1 lines removed, 2 added
- test/plugin-ui/runs-page.test.ts: changed, 9 lines removed, 80 added
- test/plugin-worker/run.test.ts: changed, 0 lines removed, 4 added
- test/plugin-worker/runs.test.ts: changed, 0 lines removed, 17 added
- test/skills/skill.test.ts: changed, 0 lines removed, 2 added
- test/ui-facade/compose.test.ts: changed, 0 lines removed, 4 added

### Tasks

- task_79647338f995 run-questions/020-record-worker-points build (completed) | Step: build | Role: build | Agent: codex | Model: gpt-6.3-astra | Effort: medium | Input: 96424 tokens | Output: 14209 tokens | Cache read: 4265555 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 638216 ms | User messages: 0
- task_587c3baecf27 run-questions/020-record-worker-points review (completed) | Step: review | Role: verify | Agent: claude | Model: claude-opus-5-5 | Effort: medium | Input: 22 tokens | Output: 8225 tokens | Cache read: 910792 tokens | Cache write: 109758 tokens | Cost: not available (agent did not report a cost attributable to the task) | Duration: 222350 ms | User messages: 0
<!-- end-report:end -->
