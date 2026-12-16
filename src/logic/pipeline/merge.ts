import { type MergedRun, PipelineError } from "../pipeline.contract/index.ts";
import { notifyMerged } from "./hook-events.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";
import { workingTasksOf } from "./working.ts";

// The user merges a finished run's branch into the branch the run started from
// (docs/domain-model.md, "Runs").

export async function mergeRun(
  { runner, checkouts, hooks, evolutionAt }: RunsDependencies,
  runId: string,
): Promise<MergedRun> {
  const run = await asRefusal(checkouts.recordOf(runId));
  if (run === null) {
    throw new PipelineError(
      `This clone holds no record of the run ${runId}, so the branch it started from is unknown. Merge its branch by hand.`,
    );
  }
  if (run.branches === null) {
    throw new PipelineError(
      `The run ${runId} worked in ${run.checkout} without a branch of its own, so there is nothing to merge. Its commits are on that checkout's branch already.`,
    );
  }
  const working = await workingTasksOf(runner, run);
  if (working.length > 0) {
    throw new PipelineError(
      `The run ${runId} still works on ${working.map((task) => `"${task.title}"`).join(", ")}. Wait until its tasks finished, or end its workers and close the coordinator's terminal, then merge again.`,
    );
  }
  const { run: branch, base } = run.branches;
  const merged = await asRefusal(checkouts.merge(base, branch));
  if (merged.outcome === "conflict") return { runId, branch, base, ...merged };
  // The checkout the run started from holds the merge, so its setting decides on the coach.
  await notifyMerged(hooks, run, merged.commit);
  const coach = await (await evolutionAt(run.checkout)).afterMerge();
  return { runId, branch, base, ...merged, coach };
}
