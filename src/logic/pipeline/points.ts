import type { RunPoint } from "../../data/run-checkouts.contract/index.ts";
import { PipelineError } from "../pipeline.contract/index.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";

export async function recordPoint(
  { runner, checkouts }: RunsDependencies,
  input: Omit<RunPoint, "run" | "step">,
): Promise<RunPoint> {
  const session = runner.ownSession();
  const { item } = input;
  for (const { runId, tasks } of await runner.runsOf(item)) {
    const held = tasks.find((task) => task.worker === session);
    if (!held) continue;
    const step = held.title.slice(item.length + 1);
    if (!step.trim())
      throw new PipelineError(
        `Task ${held.taskId} has no step. Check its title in run ${runId}.`,
      );
    const point = { ...input, run: runId, step };
    await asRefusal(checkouts.appendPoint(point));
    return point;
  }
  throw new PipelineError(
    `Session ${session} holds no task for ${item}. Record the point from its worker before finishing the task.`,
  );
}
