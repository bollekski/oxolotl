import type {
  StoredRun,
  StoredTask,
} from "../../data/run-store.contract/index.ts";
import type { RunTask } from "../runner.contract/index.ts";

// The task states of a run, with the semantics a runner with a task graph of its own shows
// (docs/components.md, "task-graph"): a task is ready when no worker took it and every dep
// completed; a task whose dep failed stays pending.

/** Whether a worker may take the task now. */
export function isReady(run: StoredRun, task: StoredTask): boolean {
  return (
    task.session === null &&
    task.outcome === null &&
    task.deps.every((dep) => taskOf(run, dep).outcome?.state === "completed")
  );
}

/** Whether a worker holds the task: it took it and has not ended it. */
export function isHeld(
  task: StoredTask,
): task is StoredTask & { session: string } {
  return task.session !== null && task.outcome === null;
}

export function runTaskOf(task: StoredTask): RunTask {
  return {
    taskId: task.taskId,
    title: task.title,
    state: task.outcome?.state ?? "open",
    worker: isHeld(task) ? task.session : null,
  };
}

export function taskOf(run: StoredRun, taskId: string): StoredTask {
  const task = run.tasks.find((candidate) => candidate.taskId === taskId);
  if (task === undefined) {
    throw new Error(
      `The run ${run.runId} has no task ${taskId}. Its run file was changed by hand; restore it.`,
    );
  }
  return task;
}

/** The run with the task replaced by its changed form. */
export function withTask(run: StoredRun, task: StoredTask): StoredRun {
  return {
    ...run,
    tasks: run.tasks.map((candidate) =>
      candidate.taskId === task.taskId ? task : candidate,
    ),
  };
}
