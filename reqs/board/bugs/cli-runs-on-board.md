---
type: bug
built: e033b37a4cba42aec46ec5768551555d7c82afc1
---
# Runs started with `oxo run start` do not appear on the board or the page Runs

## Goal
A run moves its cards and stands on the page Runs however it was started: from a view, by the user in a terminal or by an agent.

## Context
Found on 2026-12-17 after `board/070-drag-orca`.

- Cause: the views read only the index in their UI state, and only a start from a view writes into it (`startIndexedRun` in `src/host/ui-facade/run.ts`).
- Every start already writes a run record into the local git config. It lacks the items, the pipeline, the start time and the runner.
- Decision (user, 2026-12-17): the record gets these facts, and the views add recorded runs their index lacks. A view takes only runs of its own checkout and its own runner, because it cannot read the state of another runner's runs. Runs started before this change stay out.

Design: deliberately without design (no new view or state).

## Acceptance criteria
- [x] A run started with `oxo run start` appears on the board, the page Runs and the map like one started from a view
  - evidence: test/plugin-worker/runs.test.ts: shows the recorded runs of this checkout and runner once, also when no view started them (board and page Runs); test/plugin-worker/live.test.ts: shows the worker of a run no view started; test/logic/run-start.test.ts: starts a worktree from the current branch and remembers both branches (the record the CLI and the views share)
- [x] A run started from a view is listed once
  - evidence: test/plugin-worker/runs.test.ts: shows the recorded runs of this checkout and runner once (the run of the view is in the index and the records)
- [x] A run of another checkout or another runner, and a record from before this change, is left out and causes no error
  - evidence: test/plugin-worker/runs.test.ts: the same test records a run of another runner, one of another checkout and one without start; none is listed
- [x] A project folder without its own Git repository shows the board as before
  - evidence: test/plugin-worker/runs.test.ts: worker() reads the records through the real recordedRunsOf; the runs.list tests run in a project without Git
- [x] `docs/components.md`, `docs/domain-model.md` and `CHANGELOG.md` describe it
  - evidence: docs/components.md Run records, docs/domain-model.md Runs, CHANGELOG.md Unreleased
- [x] `npm run verify` passes
  - evidence: npm run verify: exit 0, 154 test files, 2128 tests passed
