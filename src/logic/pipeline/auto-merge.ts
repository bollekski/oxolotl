import type { CoachStart } from "../evolution.contract/index.ts";
import { type Pipeline, PipelineError } from "../pipeline.contract/index.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";

/**
 * Attempts a merge only when called by the coordinator from the run's own branch; resolves what the
 * merge did about the coach, or null without a merge.
 */
export async function mergeAfterVerification(
  dependencies: RunsDependencies,
  story: string,
  pipeline: Pipeline,
  from: string,
): Promise<CoachStart | null> {
  const { checkouts, runner, work } = dependencies;
  const records = await asRefusal(checkouts.records());
  const run = records.find((record) => record.coordinator === from);
  if (run === undefined || run.branches === null) return null;
  const current = await asRefusal(checkouts.current());
  const { base, run: branch } = run.branches;
  if (current.branch !== branch) return null;
  // A build can edit its own settings. The checkout the run started from controls the merge.
  const started = await dependencies.pipelinesAt(run.checkout);
  if ((await started.pipeline(pipeline.name)).merge !== "auto") return null;
  const tasks = await runner.tasksOf(run.runId);
  if (tasks.some(({ state }) => state !== "completed")) return null;
  const titles = new Set(tasks.map(({ title }) => title));
  const items = new Set(tasks.map(({ title }) => taskItem(run.runId, title)));
  if (!items.has(story)) return null;
  const verifies = pipeline.steps.filter(({ kind }) => kind === "verify");
  for (const id of items) {
    if (!verifies.some(({ id: step }) => titles.has(`${id} ${step}`)))
      return null;
    if ((await work.content(id)).delivery !== "verified") return null;
  }
  const uncommitted = await asRefusal(work.uncommitted([...items]));
  if (uncommitted.length > 0) {
    throw new PipelineError(
      `Automatic merge of run ${run.runId} requires committed verdicts. Commit ${uncommitted.join(", ")} and run advance again.`,
    );
  }
  const merged = await asRefusal(checkouts.merge(base, branch));
  if (merged.outcome === "conflict") {
    throw new PipelineError(
      `Automatic merge of run ${run.runId} into ${base} conflicts in ${merged.files.join(", ")}. Resolve the conflicts on the run branch, then run merge ${run.runId}.`,
    );
  }
  return (await dependencies.evolutionAt(run.checkout)).afterMerge();
}

function taskItem(run: string, title: string): string {
  const split = title.indexOf(" ");
  if (split <= 0) {
    throw new PipelineError(
      `The run ${run} holds the task "${title}" without an item ID and step. Fix its title and run advance again.`,
    );
  }
  return title.slice(0, split);
}
