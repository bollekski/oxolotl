import {
  type AdvancedRun,
  type Pipeline,
  PipelineError,
} from "../pipeline.contract/index.ts";
import { notifyMerged } from "./hook-events.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";

/** What the last successful advance did about merging the run. */
type AutoMerge = Pick<
  Extract<AdvancedRun, { outcome: "done" }>,
  "coach" | "mergeSkill"
>;

const noMerge: AutoMerge = { coach: null, mergeSkill: null };

/**
 * Attempts a merge only when called by the coordinator, the session `coordinator`, from the run's own branch; resolves what the
 * merge did about the coach. With a mapped merge skill it merges nothing and names the skill, in
 * the syntax of the run's coordinator agent, after the same refusals;
 * like the merge gate, the mapping comes from the checkout the run started from.
 */
export async function mergeAfterVerification(
  dependencies: RunsDependencies,
  story: string,
  pipeline: Pipeline,
  coordinator: string,
): Promise<AutoMerge> {
  const { checkouts, runner, work } = dependencies;
  const records = await asRefusal(checkouts.records());
  const run = records.find((record) => record.coordinator === coordinator);
  if (run === undefined || run.branches === null) return noMerge;
  const current = await asRefusal(checkouts.current());
  const { base, run: branch } = run.branches;
  if (current.branch !== branch) return noMerge;
  // A build can edit its own settings. The checkout the run started from controls the merge.
  const started = await dependencies.pipelinesAt(run.checkout);
  const startedPipeline = await started.pipeline(pipeline.name);
  if (startedPipeline.merge !== "auto") return noMerge;
  const tasks = await runner.tasksOf(run.runId);
  if (tasks.some(({ state }) => state !== "completed")) return noMerge;
  const titles = new Set(tasks.map(({ title }) => title));
  const items = new Set(tasks.map(({ title }) => taskItem(run.runId, title)));
  if (!items.has(story)) return noMerge;
  const verifies = pipeline.steps.filter(({ kind }) => kind === "verify");
  for (const id of items) {
    if (!verifies.some(({ id: step }) => titles.has(`${id} ${step}`)))
      return noMerge;
    if ((await work.content(id)).delivery !== "verified") return noMerge;
  }
  const uncommitted = await asRefusal(work.uncommitted([...items]));
  if (uncommitted.length > 0) {
    throw new PipelineError(
      `Automatic merge of run ${run.runId} requires committed verdicts. Commit ${uncommitted.join(", ")} and run advance again.`,
    );
  }
  const { merge: mergeSkill } = (
    await (await dependencies.settingsAt(run.checkout)).context()
  ).skills;
  if (mergeSkill !== undefined) {
    const coordinator = run.setups.coordinator ?? startedPipeline.coordinator;
    const invocation = dependencies.agents.skillInvocation(
      coordinator.agent ?? runner.defaultAgent,
      mergeSkill,
    );
    return { coach: null, mergeSkill: { invocation, branch, base } };
  }
  const merged = await asRefusal(checkouts.merge(base, branch));
  if (merged.outcome === "conflict") {
    throw new PipelineError(
      `Automatic merge of run ${run.runId} into ${base} conflicts in ${merged.files.join(", ")}. Resolve the conflicts on the run branch, then run merge ${run.runId}.`,
    );
  }
  await notifyMerged(dependencies.hooks, run, merged.commit);
  const coach = await (
    await dependencies.evolutionAt(run.checkout)
  ).afterMerge();
  return { coach, mergeSkill: null };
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
