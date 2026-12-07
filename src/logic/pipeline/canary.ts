import type {
  CanaryTask,
  RunRecord,
} from "../../data/run-checkouts.contract/index.ts";
import { type Canary, runsCandidate } from "../evolution.contract/index.ts";
import type { Pipeline } from "../pipeline.contract/index.ts";
import type { StoryRun } from "../runner.contract/index.ts";
import { stepNamed } from "./task-step.ts";

// A canary in a run (docs/evolution.md, "Measuring a candidate"): the item's id decides whether
// a task runs the candidate of a step or the live step. The run's record keeps the version each
// task got when it was created, so the end report names what ran even when the canary started or
// ended during the run.

/** The step as the item runs it: with the candidate's change when a canary gives it the candidate. */
export function withCanary<S extends { id: string }>(
  step: S,
  item: string,
  canaries: Canary[],
): S {
  const canary = canaryOfStep(step.id, canaries);
  return canary !== undefined && runsCandidate(canary, item)
    ? { ...step, ...canary.change }
    : step;
}

/** The version a task of the step gets now, for the run's record; null while no canary runs on the step. */
export function canaryTaskOf(
  { step, item, taskId }: { step: string; item: string; taskId: string },
  canaries: Canary[],
): CanaryTask | null {
  const canary = canaryOfStep(step, canaries);
  if (canary === undefined) return null;
  return {
    taskId,
    step,
    since: canary.since,
    version: runsCandidate(canary, item) ? "candidate" : "live",
  };
}

const canaryOfStep = (step: string, canaries: Canary[]) =>
  canaries.find((running) => running.step === step);

/**
 * Per canary that one of the item's tasks was created under, the end report's line that names the
 * version the item ran: candidate or live when every task of the step got that version, mixed
 * when they differ, a task created without a canary counting as live. Without the run's record,
 * a canary running now on a step the item ran gets the line unknown.
 */
export function canaryLines(
  item: string,
  pipeline: Pipeline,
  run: StoryRun,
  record: RunRecord | null,
  canaries: Canary[],
): string[] {
  const tasks = run.tasks.map(({ taskId, title }) => ({
    taskId,
    step: stepNamed(pipeline, title.slice(item.length + 1))?.id,
  }));
  if (record === null)
    return canaries
      .filter((canary) => tasks.some(({ step }) => step === canary.step))
      .map(
        (canary) =>
          `- Canary of ${canary.step} since ${canary.since}: unknown, this clone keeps no record of the run ${run.runId}`,
      );
  const recorded = tasks.flatMap(
    ({ taskId }) =>
      record.canaryTasks.find((task) => task.taskId === taskId) ?? [],
  );
  const versionOf = (taskId: string) =>
    recorded.find((task) => task.taskId === taskId)?.version ?? "live";
  return distinctCanaries(recorded).map(({ step, since }) => {
    const versions = new Set(
      tasks
        .filter((task) => task.step === step)
        .map(({ taskId }) => versionOf(taskId)),
    );
    const [only] = versions;
    return `- Canary of ${step} since ${since}: ${versions.size === 1 && only !== undefined ? only : "mixed"}`;
  });
}

function distinctCanaries(tasks: CanaryTask[]): CanaryTask[] {
  return tasks.filter(
    (task, index) =>
      tasks.findIndex(
        (earlier) => earlier.step === task.step && earlier.since === task.since,
      ) === index,
  );
}
