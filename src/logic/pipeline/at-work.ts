import {
  type KnownRun,
  type Pipeline,
  PipelineError,
  type Pipelines,
  type Step,
  type TaskAtWork,
} from "../pipeline.contract/index.ts";
import type { Runner, RunTask } from "../runner.contract/index.ts";

// Which agent works on which story now (docs/domain-model.md, "Runs"): nothing is stored, the
// story and step come from the titles of the runs' tasks, `<story> <step>`, `<story> fix-<n>` and
// `<story> <verify step>-<n>`.

export async function tasksAtWork(
  { pipelines, runner }: { pipelines: Pipelines; runner: Runner },
  runs: KnownRun[],
  pipelineName: string,
): Promise<TaskAtWork[]> {
  const pipeline = await pipelines.pipeline(pipelineName);
  const listed = await Promise.all(
    runs.map(async (run) => ({ run, tasks: await runner.tasksOf(run.runId) })),
  );
  return listed.flatMap(({ run, tasks }) =>
    tasks.flatMap((task) => {
      const prefix = `${run.story} `;
      if (task.worker === null || !task.title.startsWith(prefix)) return [];
      const step = stepOf(pipeline, task, task.title.slice(prefix.length), run);
      return [
        {
          story: run.story,
          runId: run.runId,
          taskId: task.taskId,
          step: step.id,
          agent: step.agent ?? runner.defaultAgent,
          worker: task.worker,
        },
      ];
    }),
  );
}

type AnyStep = Pick<Step, "id" | "agent">;

/** The step a task's title names after the story's id. */
function stepOf(
  pipeline: Pipeline,
  task: RunTask,
  title: string,
  run: KnownRun,
): AnyStep {
  const step = stepNamed(pipeline, title);
  if (step === null) {
    throw new PipelineError(
      `The run ${run.runId} holds the task "${task.title}", whose step "${title}" is no step of the pipeline "${pipeline.name}". Rename the task after a step of that pipeline, or start the run anew.`,
    );
  }
  return step;
}

function stepNamed(pipeline: Pipeline, title: string): AnyStep | null {
  const named = (id: string) =>
    pipeline.steps.find((candidate) => candidate.id === id) ?? null;
  if (/^fix-\d+$/.test(title) && pipeline.fix !== null) return pipeline.fix;
  const round = /^(.+)-\d+$/.exec(title);
  return named(title) ?? (round?.[1] === undefined ? null : named(round[1]));
}
