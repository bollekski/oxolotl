import { type Pipeline, PipelineError } from "../pipeline.contract/index.ts";
import type { Runner, StoryRun } from "../runner.contract/index.ts";

/** The limit of fix rounds: none for a pipeline without a fix step. */
export function fixRoundsOf(pipeline: Pipeline): number {
  return pipeline.fix === null ? 0 : pipeline.fix.rounds;
}

export async function requireRun(
  runner: Runner,
  story: string,
  runId?: string,
): Promise<StoryRun> {
  const run = await runOfItem(runner, story, runId);
  if (run === null) {
    throw new PipelineError(
      `There is no run of ${story}. Start one with run start.`,
    );
  }
  return run;
}

export async function runOfItem(
  runner: Runner,
  story: string,
  runId?: string,
): Promise<StoryRun | null> {
  if (runId === undefined) return runner.runOf(story);
  const tasks = (await runner.tasksOf(runId)).filter(({ title }) =>
    title.startsWith(`${story} `),
  );
  if (tasks.length === 0) {
    throw new PipelineError(
      `Run ${runId} has no tasks for ${story}. Choose the run of that item.`,
    );
  }
  return { runId, tasks };
}

/** The highest round of the run's fix tasks; 0 before the first fix round. */
export function latestRoundOf(run: StoryRun, story: string): number {
  const prefix = `${story} fix-`;
  const rounds = run.tasks
    .filter(({ title }) => title.startsWith(prefix))
    .map(({ title }) => roundIn(title, prefix.length, run.runId));
  return Math.max(0, ...rounds);
}

function roundIn(title: string, start: number, runId: string): number {
  const round = title.slice(start);
  if (!/^\d+$/.test(round)) {
    throw new PipelineError(
      `The run ${runId} holds the task "${title}", whose title looks like a fix task but carries no round number. Rename or remove that task, then call run advance again.`,
    );
  }
  return Number(round);
}
