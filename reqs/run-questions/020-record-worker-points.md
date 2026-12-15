---
type: story
refs: [docs/domain-model.md]
disposition: ready-for-agent
review: required
built: ab5e41595b7721cf17e6c050cff4ee066ecfde3b
verified: 94833129ef90770d5bcd2c88068896811feb9f80 review
---
# The user sees in the run which points a worker decided or left to them

## Goal
A choice a worker took on its own, or an action it leaves to the user, survives the end of its
session: it is recorded through `oxo`, and the user sees it in the tab Runs and in the end report.

## Context
Design: deliberately without design (user, 2026-12-15).

Decided in `run-questions/010-worker-decisions` (answers of 2026-12-15). Today `taskReport` in
`src/logic/pipeline/brief-texts.ts` offers a worker `run ask`, `run complete` and `run fail`; a
point it decided itself ends in the free text of `--result`. The end report
(`src/logic/pipeline/end-report.ts`) does not carry it.

- Two kinds: a choice to confirm and an action for the user. An explanation stays in the result
  text and is no point.
- A point names its kind, what was chosen or is to be done, and the reason. The item, step and run
  belong to it, so the user sees who reports.
- The worker records a point before it finishes its task. The run does not wait for an answer.
  What blocks the work stays a question through `run ask`.
- Name of the command and place of the record are the builder's choice, behind the existing
  contracts and for every work store and runner.

- The user only needs one visible place: the run in the tab Runs of the editor shows its points
  (the place is the agent's proposal). The user turns a point into work by hand.

Out of scope: answering or closing a point, any work oxolotl starts from one, the coach, the list
"Needs you" and the native views of other hosts.

Fits one session: one command, one brief text, one section of the end report and one in the tab Runs.

## Acceptance criteria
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
