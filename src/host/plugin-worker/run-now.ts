// The current status of one indexed run, for one row of the Runs page.
import {
  type Runner,
  RunnerError,
  type RunTask,
  UnknownRunError,
} from "../../logic/runner.contract/index.ts";
import type { IndexedRun, RunNow } from "../plugin-worker.contract/index.ts";
import type { OrcaStorage } from "./orca.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  keepFinalTasks,
  readRunIndex,
} from "./run.ts";
import type { RunnerReads, RunnerReadsOf } from "./runner-reads.ts";

/** The runner of the project in this folder; main.ts binds it. */
export type RunnerOf = (projectDir: string) => Runner;

export type RunStatusSources = {
  runnerReadsOf: RunnerReadsOf;
  isRunBranchMerged: (projectDir: string, runId: string) => Promise<boolean>;
  unreadable: IsUnreadableStore;
};

/** The run's tasks, coordinator and merge status; unknown when the index or runner no longer has it. */
export async function readRunNow(
  storage: OrcaStorage,
  projectDir: string,
  runId: string,
  sources: RunStatusSources,
): Promise<RunNow> {
  const index = await readRunIndex(storage, projectDir);
  if (index === null)
    return { kind: "unreadable", cause: brokenRunIndexCause(projectDir) };
  const run = index.findLast((entry) => entry.runId === runId);
  return run === undefined
    ? { kind: "unknown" }
    : runNow(storage, projectDir, run, sources);
}

async function runNow(
  storage: OrcaStorage,
  projectDir: string,
  run: IndexedRun,
  { runnerReadsOf, isRunBranchMerged, unreadable }: RunStatusSources,
): Promise<RunNow> {
  try {
    const { tasks, coordinatorClosed } =
      run.finalTasks === undefined
        ? await runnerStatus(run, runnerReadsOf(projectDir))
        : { tasks: run.finalTasks, coordinatorClosed: true };
    if (run.finalTasks === undefined && hasEnded(coordinatorClosed, tasks))
      await keepFinalTasks(storage, projectDir, run.runId, tasks);
    const merged =
      run.merged ||
      (run.worktree &&
        coordinatorClosed &&
        tasks.length > 0 &&
        tasks.every(({ state }) => state === "completed") &&
        (await isRunBranchMerged(projectDir, run.runId)));
    return {
      kind: "known",
      tasks,
      coordinatorClosed,
      ...(merged ? { merged: true } : {}),
    };
  } catch (error) {
    if (error instanceof UnknownRunError) return { kind: "unknown" };
    if (error instanceof RunnerError || unreadable(error))
      return { kind: "unreadable", cause: error.message };
    throw error;
  }
}

async function runnerStatus(run: IndexedRun, runner: RunnerReads) {
  const [coordinatorClosed, tasks] = await Promise.all([
    runner.coordinatorClosed(run.coordinator),
    runner.tasksOf(run.runId),
  ]);
  // The coordinator can add tasks until it closes, so tasks read beside it may lack its last ones.
  return hasEnded(coordinatorClosed, tasks)
    ? { tasks: await runner.confirmedTasksOf(run.runId), coordinatorClosed }
    : { tasks, coordinatorClosed };
}

/** A run whose coordinator closed and whose tasks are all settled changes no more. */
function hasEnded(
  coordinatorClosed: boolean,
  tasks: readonly RunTask[],
): boolean {
  return coordinatorClosed && tasks.every(({ state }) => state !== "open");
}
