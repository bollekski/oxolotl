import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import type { ProjectContext } from "../../data/project-settings.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import {
  type AdvancedRun,
  type Fix,
  type Pipeline,
  PipelineError,
  type Step,
} from "../pipeline.contract/index.ts";
import type {
  PlannedTask,
  Runner,
  RunTask,
  StoryRun,
} from "../runner.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";
import { mergeAfterVerification } from "./auto-merge.ts";
import { taskBriefOf } from "./brief.ts";
import { canaryTaskOf, withCanary } from "./canary.ts";
import { saveEndReport } from "./end-report.ts";
import { verifySteps } from "./plan.ts";
import { asRefusal } from "./refusal.ts";
import {
  fixRoundsOf,
  latestRoundOf,
  requireRun,
  runOfItem,
} from "./run-progress.ts";
import type { RunsDependencies } from "./runs.ts";
import { setupsOfRun, withRecordedSetups } from "./setups.ts";
import { skillInvocationFor } from "./step-skill.ts";

// The one decision of oxolotl in a run (ADR-0012). Nothing is stored: the rounds come from the
// titles of the run's tasks, `<story> fix-<n>` and `<story> <verify step>-<n>` (docs/domain-model.md,
// "Runs").

/** Where a run of an unmet item stands after its latest verify. */
type UnmetRunState = {
  pipeline: Pipeline;
  verify: Step[];
  item: ItemContent;
  run: StoryRun;
  /** The highest fix round of the run; 0 before the first. */
  latestRound: number;
  /** no_progress: below the limit, but the latest fix round changed no code. */
  position: "round_open" | "below_limit" | "no_progress" | "at_limit";
};

type RunState =
  | { delivery: "verified"; pipeline: Pipeline; item: ItemContent }
  | ({ delivery: "unmet" } & UnmetRunState);

/**
 * Reads the item's delivery and, when it is unmet, after a verdict `changes` or with an open
 * criterion, its run and how far its fix rounds went. Throws PipelineError for an item without a
 * verdict, one without a run, and a run whose latest round lacks a task or holds a failed one.
 */
async function runStateOf(
  dependencies: RunsDependencies,
  story: string,
  pipelineName: string,
  runId?: string,
): Promise<RunState> {
  const { work, pipelines, runner } = dependencies;
  const pipeline = await pipelines.pipeline(pipelineName);
  const verify = verifySteps(pipeline);
  const item = await work.content(story);
  const delivery = verdictDeliveryOf(item);
  if (delivery === "verified") return { delivery, pipeline, item };
  const run = await requireRun(runner, story, runId);
  const latestRound = latestRoundOf(run, story);
  const unmet = {
    delivery,
    // A fix round runs with the setups the run started with.
    pipeline: withRecordedSetups(
      pipeline,
      await setupsOfRun(dependencies, run.runId),
    ),
    verify,
    item,
    run,
    latestRound,
  } as const;
  if (latestRound > 0 && !roundCompleted(unmet)) {
    return { ...unmet, position: "round_open" };
  }
  if (latestRound >= fixRoundsOf(pipeline)) {
    return { ...unmet, position: "at_limit" };
  }
  if (latestRound > 0 && !(await latestRoundChangedCode(dependencies, item))) {
    return { ...unmet, position: "no_progress" };
  }
  return { ...unmet, position: "below_limit" };
}

/**
 * Whether the latest fix round changed a file beside the item's record and its run report,
 * between the build before the round and the build it recorded. A store that keeps no history of
 * its builds, or an item without a build before, counts as changed: the fix rounds go on.
 */
async function latestRoundChangedCode(
  { work, checkouts }: RunsDependencies,
  item: ItemContent,
): Promise<boolean> {
  if (item.built === null) {
    throw new PipelineError(
      `${item.id} is unmet after a fix round but records no build. Record the build with built, then call run advance again.`,
    );
  }
  const earlierBuild = await work.builtAt(item.id, item.built);
  if (earlierBuild.kind === "untracked" || earlierBuild.built === null) {
    return true;
  }
  const records = [await work.locationOf(item.id), runReportOf(item.id)];
  const changed = await checkouts.changedFiles(earlierBuild.built, item.built);
  return changed.some((file) => !records.includes(file));
}

export async function advanceRun(
  dependencies: RunsDependencies,
  story: string,
  pipelineName: string,
  runId?: string,
): Promise<AdvancedRun> {
  // The coordinator calls advance from its own session, which a fix round's tasks come from and
  // which tells the run whose branch an automatic merge may take.
  const coordinator = dependencies.runner.ownSession();
  const state = await runStateOf(dependencies, story, pipelineName, runId);
  if (state.delivery === "unmet" && state.position === "round_open") {
    return { story, outcome: "round_open", round: state.latestRound };
  }
  const currentRun =
    state.delivery === "verified"
      ? await runOfItem(dependencies.runner, story, runId)
      : state.run;
  const openTasks = openTaskTitles(currentRun);
  if (openTasks.length > 0) return { story, outcome: "tasks_open", openTasks };
  if (state.delivery === "verified") {
    const end =
      currentRun === null
        ? null
        : await saveEndReport(
            dependencies,
            state.item,
            state.pipeline,
            currentRun,
            "done",
          );
    try {
      const merge = await mergeAfterVerification(
        dependencies,
        story,
        state.pipeline,
        coordinator,
      );
      return { story, outcome: "done", ...merge };
    } finally {
      // The item is done even when the merge is refused, such as on a conflict.
      await end?.notify();
    }
  }
  const { pipeline, verify, item, run, latestRound } = state;
  const limit = fixRoundsOf(pipeline);
  switch (state.position) {
    case "at_limit":
      return {
        story,
        outcome: "limit_reached",
        limit,
        openCriteria: openCriterionTexts(item),
      };
    case "no_progress":
      return {
        story,
        outcome: "no_progress",
        round: latestRound,
        openCriteria: openCriterionTexts(item),
      };
    case "below_limit":
      break;
  }
  const round = latestRound + 1;
  const fix = pipeline.fix;
  if (fix === null)
    throw new Error(
      `pipeline: ${story} is below the limit of a pipeline without fix rounds; a bug in src/logic/pipeline/advance.ts, report it`,
    );
  const context = await dependencies.settings.context();
  const canaries = await asRefusal(dependencies.evolution.canaries());
  const planned = fixRound({
    fix: withCanary(fix, story, canaries),
    verify,
    item,
    context,
    round,
    cli: dependencies.cli,
    runner: dependencies.runner,
    agents: dependencies.agents,
  });
  const created = await dependencies.runner.addTasks(
    run.runId,
    planned.map(({ task }) => task),
  );
  const fixTask = canaryTaskOf(
    {
      step: fix.id,
      item: story,
      taskId: createdTaskId(created, `fix-${round}`),
    },
    canaries,
  );
  if (fixTask !== null)
    await asRefusal(
      dependencies.checkouts.recordCanaryTasks(run.runId, [fixTask]),
    );
  return {
    story,
    outcome: "fix_round",
    round,
    limit,
    tasks: planned.map(({ step, task }) => ({
      step,
      title: task.title,
      taskId: createdTaskId(created, task.key),
      story,
    })),
  };
}

/**
 * The titles of the item's tasks that have not completed. A verdict counts only once every task of
 * the item completed, so a later verify step, such as a review, still runs and records its own.
 * A failed task would keep the item from its decision for good, so it throws instead.
 */
function openTaskTitles(run: StoryRun | null): string[] {
  if (run === null) return [];
  const failed = run.tasks.find((task) => task.state === "failed");
  if (failed !== undefined) {
    throw new PipelineError(
      `The task "${failed.title}" in the run ${run.runId} failed, so run advance cannot decide on its item. Retry that task, or end the run.`,
    );
  }
  return run.tasks
    .filter((task) => task.state === "open")
    .map((task) => task.title);
}

function openCriterionTexts(item: ItemContent): string[] {
  return item.criteria.filter(({ ticked }) => !ticked).map(({ text }) => text);
}

function verdictDeliveryOf({
  id,
  delivery,
}: ItemContent): "verified" | "unmet" {
  if (delivery === "verified" || delivery === "unmet") return delivery;
  throw new PipelineError(
    `${id} has no verdict: its delivery is ${delivery}. Call run advance after a verify task recorded its verdict.`,
  );
}

const roundTitle = (story: string, step: string, round: number) =>
  `${story} ${step}-${round}`;

/**
 * Whether the round's tasks completed. A failed task of the round would keep it open for
 * good, so it throws instead.
 */
function roundCompleted({
  run,
  item,
  verify,
  latestRound: round,
}: Omit<UnmetRunState, "position">): boolean {
  const tasks = ["fix", ...verify.map((step) => step.id)].map((step) =>
    roundTask(run, roundTitle(item.id, step, round)),
  );
  for (const task of tasks) {
    if (task.state === "failed") {
      throw new PipelineError(
        `The task "${task.title}" of round ${round} in the run ${run.runId} failed, so the round cannot end. Retry that task, or end the run.`,
      );
    }
  }
  return tasks.every((task) => task.state === "completed");
}

function roundTask(run: StoryRun, title: string): RunTask {
  const task = run.tasks.find((candidate) => candidate.title === title);
  if (task === undefined) {
    throw new PipelineError(
      `The run ${run.runId} holds a fix round without the task "${title}". Add that task to the run, or end the run.`,
    );
  }
  return task;
}

function fixRound(input: {
  fix: Fix;
  verify: Step[];
  item: ItemContent;
  context: ProjectContext;
  round: number;
  cli: string;
  runner: Runner;
  agents: Pick<AgentCatalog, "skillInvocation">;
}): { step: string; task: PlannedTask }[] {
  const { fix, verify, item, context, round, cli, runner, agents } = input;
  const fixKey = `fix-${round}`;
  const steps = [
    { ...fix, id: "fix", kind: "fix" as const, deps: [] },
    ...verify.map((step) => ({
      ...step,
      deps:
        step.deps.length === 0
          ? [fixKey]
          : step.deps.map((dep) => `${dep}-${round}`),
    })),
  ];
  return steps.map((step) => ({
    step: step.id,
    task: {
      key: `${step.id}-${round}`,
      title: roundTitle(item.id, step.id, round),
      brief: taskBriefOf(
        step,
        item,
        context,
        cli,
        skillInvocationFor(runner, agents, step),
      ),
      deps: step.deps,
    },
  }));
}

function createdTaskId(
  created: { key: string; taskId: string }[],
  key: string,
): string {
  const task = created.find((candidate) => candidate.key === key);
  if (task === undefined) {
    throw new Error(
      `The runner added no task for ${key}. The runner must add every task of the fix round.`,
    );
  }
  return task.taskId;
}
