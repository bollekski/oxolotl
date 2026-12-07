import {
  type HeldTask,
  type KnownRun,
  type Pipeline,
  PipelineError,
  type Pipelines,
  type Step,
  type TaskAtWork,
} from "../pipeline.contract/index.ts";
import type { Runner } from "../runner.contract/index.ts";
import type { RunsDependencies } from "./runs.ts";
import { setupsOfRun, withRecordedSetups } from "./setups.ts";
import { stepNamed } from "./task-step.ts";

// Which agent works on which story now (docs/domain-model.md, "Runs"): the story and step come
// from the titles of the tasks the workers hold, `<story> <step>`, `<story> fix-<n>` and
// `<story> <verify step>-<n>`, the agent from the step as the run's start set it.

export async function tasksAtWork(
  dependencies: {
    pipelines: Pipelines;
    runner: Pick<Runner, "defaultAgent">;
  } & Pick<RunsDependencies, "checkouts">,
  runs: KnownRun[],
  held: HeldTask[],
): Promise<TaskAtWork[]> {
  const { runner } = dependencies;
  const known = await withPipelines(dependencies, runs);
  return held.flatMap((task) => {
    const owner = known.findLast(({ run }) =>
      task.title.startsWith(`${run.story} `),
    );
    if (owner === undefined) return [];
    const { run, pipeline } = owner;
    const step = stepOf(pipeline, task, run);
    return [
      {
        story: run.story,
        runId: run.runId,
        step: step.id,
        agent: step.agent ?? runner.defaultAgent,
        worker: task.worker,
      },
    ];
  });
}

/** Each run with its pipeline, read once per name, and the setups its start set. */
async function withPipelines(
  dependencies: { pipelines: Pipelines } & Pick<RunsDependencies, "checkouts">,
  runs: KnownRun[],
): Promise<{ run: KnownRun; pipeline: Pipeline }[]> {
  const { pipelines } = dependencies;
  const read = new Map<string, Promise<Pipeline>>();
  const pipelineNamed = (name: string) => {
    const known = read.get(name) ?? pipelines.pipeline(name);
    read.set(name, known);
    return known;
  };
  return Promise.all(
    runs.map(async (run) => ({
      run,
      pipeline: withRecordedSetups(
        await pipelineNamed(run.pipeline),
        await setupsOfRun(dependencies, run.runId),
      ),
    })),
  );
}

type AnyStep = Pick<Step, "id" | "agent">;

/** The step a task's title names after the story's id. */
function stepOf(pipeline: Pipeline, task: HeldTask, run: KnownRun): AnyStep {
  const title = task.title.slice(run.story.length + 1);
  const step = stepNamed(pipeline, title);
  if (step === null) {
    throw new PipelineError(
      `The run ${run.runId} holds the task "${task.title}", whose step "${title}" is no step of the pipeline "${pipeline.name}". Rename the task after a step of that pipeline, or start the run anew.`,
    );
  }
  return step;
}
