// The current status of one indexed run, for one row of the Runs page.
import {
  type Runner,
  RunnerError,
  UnknownRunError,
} from "../../logic/runner.contract/index.ts";
import type { IndexedRun, RunNow } from "../plugin-worker.contract/index.ts";
import type { OrcaStorage } from "./orca.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  readRunIndex,
} from "./run.ts";

/** The runner of the project in this folder; main.ts binds it. */
export type RunnerOf = (projectDir: string) => Runner;

export type RunStatusSources = {
  runnerOf: RunnerOf;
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
    : runNow(projectDir, run, sources);
}

async function runNow(
  projectDir: string,
  run: IndexedRun,
  { runnerOf, isRunBranchMerged, unreadable }: RunStatusSources,
): Promise<RunNow> {
  const runner = runnerOf(projectDir);
  try {
    const [tasks, coordinatorClosed] = await Promise.all([
      runner.tasksOf(run.runId),
      runner.coordinatorClosed(run.coordinator),
    ]);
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
