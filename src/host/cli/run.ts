import type {
  AdvancedRun,
  DeferredRun,
  MergedRun,
  RunPoint,
  StartedRun,
} from "../../logic/pipeline.contract/index.ts";
import type {
  AskedQuestion,
  ReadyTask,
  TaskOutcome,
  WorkerEvent,
} from "../../logic/runner.contract/index.ts";
import type { Texts } from "./texts/index.ts";

// Output of `run start`, `run advance`, `run defer`, `run merge` and the task commands of a run. The JSON is
// the versioned contract of docs/cli-json.md (ADR-0009).

const runStartSchemaVersion = 2;
const runAdvanceSchemaVersion = 1;
const runDeferSchemaVersion = 1;
const runMergeSchemaVersion = 1;
const runTaskSchemaVersion = 1;

export function renderPointsJson(points: RunPoint[]): string {
  return json({ schemaVersion: runTaskSchemaVersion, points });
}

export function renderPointsLines(points: RunPoint[]): string {
  return lines(
    points.map(
      ({ kind, text, reason, item, step, run }) =>
        `${run} ${item} ${step} ${kind}: ${text} — ${reason}`,
    ),
  );
}

export function renderRunReadyJson(runId: string, tasks: ReadyTask[]): string {
  return json({ schemaVersion: runTaskSchemaVersion, runId, tasks });
}

export function renderRunReadyLines(
  runId: string,
  tasks: ReadyTask[],
  texts: Texts,
): string {
  return tasks.length === 0
    ? lines([texts.runReadyNone(runId)])
    : lines(tasks.map((task) => `${task.taskId} ${task.title}`));
}

export function renderRunDispatchJson(runId: string, taskId: string): string {
  return json({ schemaVersion: runTaskSchemaVersion, runId, taskId });
}

export function renderRunWaitJson(
  runId: string,
  events: WorkerEvent[],
): string {
  return json({ schemaVersion: runTaskSchemaVersion, runId, events });
}

export function renderRunWaitLines(
  runId: string,
  events: WorkerEvent[],
  texts: Texts,
): string {
  return events.length === 0
    ? lines([texts.runWaitTimedOut(runId)])
    : lines(events.map((event) => texts.runWorkerEvent(event)));
}

export function renderRunReportJson(
  runId: string,
  taskId: string,
  outcome: TaskOutcome,
): string {
  return json({ schemaVersion: runTaskSchemaVersion, runId, taskId, outcome });
}

export function renderRunAnswerJson(runId: string, questionId: string): string {
  return json({ schemaVersion: runTaskSchemaVersion, runId, questionId });
}

export function renderRunAskJson(asked: AskedQuestion): string {
  return json({ schemaVersion: runTaskSchemaVersion, ...asked });
}

function json(answer: object): string {
  return `${JSON.stringify(answer, null, 2)}\n`;
}

export function renderRunStartJson(runs: StartedRun[]): string {
  return `${JSON.stringify({ schemaVersion: runStartSchemaVersion, runs }, null, 2)}\n`;
}

export function renderRunStartLines(runs: StartedRun[], texts: Texts): string {
  return lines(
    runs.flatMap((run) => [
      texts.runStarted(run.stories, run.runId, run.worktree.path),
      ...run.tasks.map((task) => `  ${task.taskId} ${task.title}`),
      texts.runCoordinator(run.coordinator.handle),
    ]),
  );
}

export function renderRunAdvanceJson(advanced: AdvancedRun): string {
  return `${JSON.stringify({ schemaVersion: runAdvanceSchemaVersion, ...advanced }, null, 2)}\n`;
}

export function renderRunAdvanceLines(
  advanced: AdvancedRun,
  texts: Texts,
): string {
  switch (advanced.outcome) {
    case "done":
      return lines([
        texts.runDone(advanced.story),
        ...(advanced.coach === null
          ? []
          : [texts.coachAfterMerge(advanced.coach)]),
        ...(advanced.mergeSkill === null
          ? []
          : [texts.runMergeSkill(advanced.mergeSkill)]),
      ]);
    case "fix_round":
      return lines([
        texts.runFixRound(advanced.story, advanced.round, advanced.limit),
        ...advanced.tasks.map((task) => `  ${task.taskId} ${task.title}`),
      ]);
    case "tasks_open":
      return lines([
        texts.runTasksOpen(advanced.story),
        ...advanced.openTasks.map((title) => `  ${title}`),
      ]);
    case "round_open":
      return lines([texts.runRoundOpen(advanced.story, advanced.round)]);
    case "no_progress":
      return lines([
        texts.runNoProgress(advanced.story, advanced.round),
        ...advanced.openCriteria.map((criterion) => `  - ${criterion}`),
      ]);
    case "limit_reached":
      return lines([
        texts.runLimitReached(advanced.story, advanced.limit),
        ...advanced.openCriteria.map((criterion) => `  - ${criterion}`),
      ]);
  }
}

export function renderRunDeferJson(deferred: DeferredRun): string {
  return `${JSON.stringify({ schemaVersion: runDeferSchemaVersion, ...deferred }, null, 2)}\n`;
}

export function renderRunDeferLines(
  deferred: DeferredRun,
  texts: Texts,
): string {
  return lines([
    texts.runDeferred(
      deferred.story,
      deferred.report.file,
      deferred.report.commit,
    ),
  ]);
}

export function renderRunFinishLines(
  finished: DeferredRun,
  texts: Texts,
): string {
  return lines([
    texts.runFinished(
      finished.story,
      finished.report.file,
      finished.report.commit,
    ),
  ]);
}

export function renderRunMergeJson(merged: MergedRun): string {
  return `${JSON.stringify({ schemaVersion: runMergeSchemaVersion, ...merged }, null, 2)}\n`;
}

export function renderRunMergeLines(merged: MergedRun, texts: Texts): string {
  switch (merged.outcome) {
    case "merged":
      return lines([
        texts.runMerged(merged.branch, merged.base, merged.commit),
        texts.coachAfterMerge(merged.coach),
      ]);
    case "conflict":
      return lines([
        texts.runMergeConflict(merged.branch, merged.base),
        ...merged.files.map((file) => `  - ${file}`),
      ]);
  }
}

function lines(entries: string[]): string {
  return entries.map((line) => `${line}\n`).join("");
}
