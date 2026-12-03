import type { RunRecord } from "../../data/run-checkouts.contract/index.ts";
import {
  type Runner,
  type RunTask,
  UnknownRunError,
} from "../runner.contract/index.ts";

/**
 * The tasks that keep the run working: those a worker holds, and while the coordinator's
 * terminal is open every other open one. Empty for a finished or stopped run, and for a run the
 * runner no longer knows.
 */
export async function workingTasksOf(
  runner: Runner,
  run: RunRecord,
): Promise<RunTask[]> {
  const tasks = await knownTasksOf(runner, run.runId);
  const open = tasks.filter((task) => task.state === "open");
  if (open.length === 0) return [];
  return (await runner.coordinatorClosed(run.coordinator))
    ? open.filter((task) => task.worker !== null)
    : open;
}

async function knownTasksOf(runner: Runner, runId: string): Promise<RunTask[]> {
  try {
    return await runner.tasksOf(runId);
  } catch (error) {
    if (error instanceof UnknownRunError) return [];
    throw error;
  }
}
