// The current status of one indexed run, for one row of the Runs page.
import {
  type Runner,
  RunnerError,
  type RunTask,
  UnknownRunError,
} from "../../logic/runner.contract/index.ts";
import type {
  IndexedRun,
  RunBranchState,
  RunNow,
} from "../ui-facade.contract/index.ts";
import type { UiState } from "../ui-state.contract/index.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  keepFinalTasks,
  readRunIndex,
} from "./run.ts";
import type { RunnerReads, RunnerReadsOf } from "./runner-reads.ts";

/** The runner of the project in this folder; index.ts binds it from ProjectServices. */
export type RunnerOf = (projectDir: string) => Runner;

export type RunStatusSources = {
  runnerReadsOf: RunnerReadsOf;
  runBranchState: (
    projectDir: string,
    runId: string,
  ) => Promise<RunBranchState>;
  unreadable: IsUnreadableStore;
};

/** The run's tasks, coordinator and merge status; unknown when the index or runner no longer has it. */
export async function readRunNow(
  uiState: UiState,
  projectDir: string,
  runId: string,
  sources: RunStatusSources,
): Promise<RunNow> {
  const index = await readRunIndex(uiState, projectDir);
  if (index === null)
    return { kind: "unreadable", cause: brokenRunIndexCause(projectDir) };
  const run = index.findLast((entry) => entry.runId === runId);
  return run === undefined
    ? { kind: "unknown" }
    : runNow(uiState, projectDir, run, sources);
}

export async function runNow(
  uiState: UiState,
  projectDir: string,
  run: IndexedRun,
  { runnerReadsOf, runBranchState, unreadable }: RunStatusSources,
): Promise<RunNow> {
  try {
    const { tasks, coordinatorClosed } =
      run.finalTasks === undefined
        ? await runnerStatus(run, runnerReadsOf(projectDir))
        : { tasks: run.finalTasks, coordinatorClosed: true };
    if (run.finalTasks === undefined && hasEnded(coordinatorClosed, tasks))
      await keepFinalTasks(uiState, projectDir, run.runId, tasks);
    const mergeable =
      run.worktree &&
      !run.merged &&
      coordinatorClosed &&
      tasks.length > 0 &&
      tasks.every(({ state }) => state === "completed");
    const branch = mergeable
      ? await runBranchState(projectDir, run.runId)
      : null;
    return {
      kind: "known",
      tasks,
      coordinatorClosed,
      ...(run.merged || branch === "merged" ? { merged: true } : {}),
      ...(branch === "gone" ? { branchGone: true } : {}),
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

/** A run ends when its coordinator is closed and no worker holds a task. */
function hasEnded(
  coordinatorClosed: boolean,
  tasks: readonly RunTask[],
): boolean {
  return coordinatorClosed && tasks.every(({ worker }) => worker === null);
}
