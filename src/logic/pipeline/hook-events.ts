import type {
  HookEvent,
  HookPlan,
  RunHooks,
  RunRecord,
} from "../../data/run-checkouts.contract/index.ts";
import { WorkStoreError } from "../../data/work-store.contract/index.ts";
import { PipelineError } from "../pipeline.contract/index.ts";
import { RunnerError, type WorkerEvent } from "../runner.contract/index.ts";
import { type ItemStatus, WorkError } from "../work.contract/index.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";

type Coordinator = Pick<RunsDependencies, "checkouts" | "runner"> & {
  hooks: RunHooks;
};

export function coordinatorEvents({ checkouts, runner, hooks }: Coordinator) {
  async function planFor(run: string, event: HookEvent["event"]) {
    const plan = (await asRefusal(checkouts.recordOf(run)))?.hooks;
    if (!plan) return;
    const commands = plan.commands.filter((hook) => hook.on === event);
    if (!commands.length) return;
    const { folder, branch, base, merge } = plan;
    const commit = await asRefusal(hooks.head(folder));
    return { folder, commands, common: { run, branch, base, merge, commit } };
  }

  type Transition =
    | { event: "step.started"; taskId: string }
    | { event: "step.ended"; taskId: string; outcome: "completed" | "failed" };

  async function steps(run: string, transitions: Transition[]) {
    const [first] = transitions;
    if (!first) return;
    // Dispatch already started the worker, or wait consumed its news. Preserve that result.
    try {
      const plan = await planFor(run, first.event);
      if (!plan) return;
      const tasks = await runner.tasksOf(run);
      for (const { taskId, ...transition } of transitions) {
        const task = tasks.find((candidate) => candidate.taskId === taskId);
        const parts = task?.title.match(/^(\S+) (.+)$/);
        const item = parts?.[1];
        const step = parts?.[2];
        if (!item || !step) {
          hooks.warn(
            `Cannot identify item and step of task ${taskId} in run ${run}. Check its task title.`,
          );
          continue;
        }
        await hooks.start(
          plan.folder,
          { ...plan.common, ...transition, item, step },
          plan.commands,
        );
      }
    } catch (error) {
      if (!(error instanceof PipelineError || error instanceof RunnerError))
        throw error;
      hooks.warn(
        `Cannot report ${first.event} for run ${run}. ${error.message}`,
      );
    }
  }

  return {
    dispatched: (run: string, taskId: string) =>
      steps(run, [{ event: "step.started", taskId }]),
    received(run: string, events: WorkerEvent[]) {
      const ended = events.filter(
        (news) => news.kind === "finished" || news.kind === "failed",
      );
      return steps(
        run,
        ended.map((news) => ({
          event: "step.ended",
          taskId: news.taskId,
          outcome: news.kind === "finished" ? "completed" : "failed",
        })),
      );
    },
    async userNeeded(run: string, item: string, question: string) {
      const plan = await planFor(run, "user.needed");
      if (!plan)
        throw new PipelineError(
          `Run ${run} has no user.needed hook. Follow the coordinator brief for that run.`,
        );
      await hooks.start(
        plan.folder,
        { ...plan.common, event: "user.needed", item, question },
        plan.commands,
      );
    },
  };
}

export async function notifyMerged(
  hooks: RunHooks | undefined,
  run: RunRecord,
  commit: string,
) {
  const plan = run.hooks;
  if (!hooks || !plan) return;
  const commands = plan.commands.filter((hook) => hook.on === "run.merged");
  if (!commands.length) return;
  const { branch, base, merge } = plan;
  await hooks.start(
    run.checkout,
    { event: "run.merged", run: run.runId, branch, base, merge, commit },
    commands,
  );
}

/** Reports every feature whose last open unit is `item`, which ended with the report commit. */
export async function notifyFeatures(
  work: RunsDependencies["work"],
  hooks: RunHooks,
  plan: HookPlan,
  { run, item, commit }: { run: string; item: string; commit: string },
) {
  const commands = plan.commands.filter(
    (hook) => hook.on === "feature.completed",
  );
  if (!commands.length) return;
  const { folder, branch, base, merge } = plan;
  // The item has ended already. An unreadable work tree must not cost the run its result or its end.
  try {
    for (const feature of completedFeatures(await work.status(), item))
      await hooks.start(
        folder,
        {
          event: "feature.completed",
          run,
          branch,
          base,
          merge,
          commit,
          feature,
        },
        commands,
      );
  } catch (error) {
    if (
      !(
        error instanceof PipelineError ||
        error instanceof WorkError ||
        error instanceof WorkStoreError
      )
    )
      throw error;
    hooks.warn(
      `Cannot report feature.completed for run ${run}. ${error.message}`,
    );
  }
}

function completedFeatures(items: ItemStatus[], id: string): string[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const unit = byId.get(id);
  if (!unit?.delivered || (unit.type !== "story" && unit.type !== "bug"))
    return [];
  function ancestors(item: ItemStatus) {
    const features: string[] = [];
    let parent = item.parent;
    while (parent !== null) {
      const container = byId.get(parent);
      if (!container)
        throw new PipelineError(
          `Missing parent ${parent} of ${item.id}. Check the work tree.`,
        );
      if (container.type === "feature") features.push(parent);
      parent = container.parent;
    }
    return features;
  }
  const remaining = new Set(ancestors(unit));
  for (const item of items) {
    if (
      (item.type === "story" || item.type === "bug") &&
      !item.delivered &&
      item.disposition !== "wontfix"
    )
      for (const feature of ancestors(item)) remaining.delete(feature);
  }
  return [...remaining];
}
