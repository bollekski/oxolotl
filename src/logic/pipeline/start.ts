import { shellWord } from "../../cross-cutting/shell-word.model/index.ts";
import type {
  RunHook,
  SkillMap,
} from "../../data/project-settings.contract/index.ts";
import type {
  Checkout,
  RunSetups,
} from "../../data/run-checkouts.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import type { Canary } from "../evolution.contract/index.ts";
import {
  type Pipeline,
  PipelineError,
  type PlannedRun,
  type RunRequest,
  type StartedRun,
  type StartedTask,
  type Step,
} from "../pipeline.contract/index.ts";
import type { CreatedTask, Runner } from "../runner.contract/index.ts";
import type { ItemContent, ItemStatus, Work } from "../work.contract/index.ts";
import { canaryTaskOf, withCanary } from "./canary.ts";
import { requireCommitted } from "./committed.ts";
import {
  type CoordinatorSkills,
  coordinatorBriefOf,
} from "./coordinator-brief.ts";
import { independentGroups } from "./groups.ts";
import {
  keptSteps,
  objectiveOf,
  type PlannedItem,
  type PlannedStep,
  plannedSteps,
  stepsInDepOrder,
} from "./plan.ts";
import { asRefusal } from "./refusal.ts";
import type { RunsDependencies } from "./runs.ts";
import { withSetups } from "./setups.ts";
import { workingTasksOf } from "./working.ts";

// Starting runs (docs/domain-model.md, "Runs"): everything that refuses them comes before the
// first change. A parallel start gives each group of items no blocked_by connects a run of its own.

export async function startRuns(
  dependencies: RunsDependencies,
  request: RunRequest,
  prepareWorktree?: (path: string) => Promise<void>,
): Promise<StartedRun[]> {
  const hooks = dependencies.hooks;
  const commands = hooks === undefined ? [] : await hooks.settings();
  const setups = { coordinator: request.coordinator, steps: request.setups };
  const pipeline = withSetups(
    await dependencies.pipelines.pipeline(request.pipeline),
    setups,
  );
  const steps = stepsInDepOrder(pipeline);
  requireWorktreeForParallel(request);
  const ids = takenIds(request);
  const planned = ids.map((id) => ({
    id,
    steps: stepsFor(steps, id, request.only),
  }));
  const accepted = await acceptedItems(dependencies.work, planned);
  const canaries = await asRefusal(dependencies.evolution.canaries());
  const items = mapItems(accepted, (content) => ({
    content,
    steps: stepsFor(steps, content.id, request.only).map((step) =>
      withCanary(step, content.id, canaries),
    ),
  }));
  const { worktree, parallel } = request;
  const checkout = await startableCheckout(
    dependencies,
    items.map(({ content }) => content.id),
    worktree,
  );
  const groups = await runsOfItems(
    dependencies.work,
    mapItems(items, (item) => ({ ...item, id: item.content.id })),
    parallel,
  );
  const started: StartedRun[] = [];
  for (const group of groups)
    started.push(
      await launch(dependencies, {
        pipeline,
        commands,
        items: group,
        worktree,
        checkout,
        canaries,
        setups,
        prepareWorktree,
      }),
    );
  return started;
}

/** The runs `startRuns` would make of the request now, from the same split; changes nothing. */
export async function previewRuns(
  { work, checkouts, runner }: RunsDependencies,
  request: Pick<RunRequest, "items" | "worktree" | "parallel" | "max">,
): Promise<PlannedRun[]> {
  requireWorktreeForParallel(request);
  const [first, ...rest] = takenIds(request).map((id) => ({ id }));
  if (first === undefined) return [];
  const [groups, checkout] = await Promise.all([
    runsOfItems(work, [first, ...rest], request.parallel),
    asRefusal(checkouts.current()),
  ]);
  return groups.map((group) => ({
    items: group.map(({ id }) => id),
    place: request.worktree
      ? { kind: "worktree", branch: runner.runBranch(group[0].id) }
      : { kind: "checkout", branch: checkout.branch },
  }));
}

function requireWorktreeForParallel({
  parallel,
  worktree,
}: Pick<RunRequest, "parallel" | "worktree">): void {
  if (parallel && !worktree) {
    throw new PipelineError(
      "Parallel runs each need a worktree of their own. Start with a worktree, or without parallel.",
    );
  }
}

/** The items of each run a start makes: one run of all, or with `parallel` one per independent group. */
async function runsOfItems<T extends { id: string }>(
  work: Work,
  items: NonEmpty<T>,
  parallel: boolean,
): Promise<NonEmpty<T>[]> {
  return parallel ? independentGroups(items, await work.status()) : [items];
}

/** The checkout the runs start from, once it allows them: committed items, or no run at work in it. */
async function startableCheckout(
  dependencies: RunsDependencies,
  ids: string[],
  worktree: boolean,
): Promise<Checkout> {
  const checkout = await asRefusal(dependencies.checkouts.current());
  if (worktree)
    await requireCommitted(dependencies.work, ids, checkout.branch, "run");
  else await requireIdleCheckout(dependencies, checkout.path);
  return checkout;
}

/** The ids the run takes: the first `max` of the request, all without a cap. */
function takenIds({ items, max }: Pick<RunRequest, "items" | "max">): string[] {
  if (max === null) return items;
  if (!Number.isInteger(max) || max < 1) {
    throw new PipelineError(
      `A run takes at most a whole number of items from 1, not ${max}. Raise the cap or leave it out.`,
    );
  }
  return items.slice(0, max);
}

/** The steps the item gets: every one `only` does not keep from it. */
function stepsFor(
  steps: Step[],
  item: string,
  only: RunRequest["only"],
): Step[] {
  return keptSteps(
    steps,
    (step) =>
      !Object.hasOwn(only, step.id) || only[step.id]?.includes(item) === true,
  );
}

type NonEmpty<T> = [T, ...T[]];

function mapItems<T, U>([first, ...rest]: NonEmpty<T>, map: (item: T) => U) {
  const mapped: NonEmpty<U> = [map(first), ...rest.map(map)];
  return mapped;
}

/** The items a run takes, in the order of the ids; throws for the first one it refuses. */
async function acceptedItems(
  work: Work,
  planned: { id: string; steps: Step[] }[],
): Promise<NonEmpty<ItemContent>> {
  const ids = planned.map(({ id }) => id);
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
  if (repeated !== undefined) {
    throw new PipelineError(
      `${repeated} is listed twice. List each item of the run once.`,
    );
  }
  const items: ItemContent[] = [];
  for (const [index, { id, steps }] of planned.entries()) {
    if (steps.length === 0) {
      throw new PipelineError(
        `${id} gets no step of the pipeline. Give it at least one step, or leave it out of the run.`,
      );
    }
    items.push(
      steps.some((step) => step.kind === "build")
        ? await acceptedItem(work, id, ids.slice(0, index))
        : await builtItem(work, id),
    );
  }
  const [first, ...rest] = items;
  if (first === undefined) {
    throw new PipelineError("A run needs at least one item. Name one.");
  }
  return [first, ...rest];
}

/** An item that gets no build step: its build is there to check. */
async function builtItem(work: Work, id: string): Promise<ItemContent> {
  const item = await work.content(id);
  if (item.delivery !== "built") {
    throw new PipelineError(
      `${id} is not built: its delivery is ${item.delivery}. Without a build step a run checks an item with delivery built; give ${id} a build step.`,
    );
  }
  return item;
}

async function acceptedItem(
  work: Work,
  id: string,
  earlier: string[],
): Promise<ItemContent> {
  const item = await work.content(id);
  switch (item.type) {
    case "todo":
      if (item.done !== null) {
        throw new PipelineError(
          `${id} is done since ${item.done}. A run takes an open todo.`,
        );
      }
      return item;
    case "debt":
      if (item.state === "paid" || item.state === "superseded") {
        const payer = item.paidBy === null ? "" : ` by ${item.paidBy}`;
        throw new PipelineError(
          `${id} is ${item.state}${payer}. A run takes an open or accepted debt.`,
        );
      }
      return item;
    case "story":
    case "bug":
      await requireFrontier(work, id, earlier);
      return item;
  }
}

async function requireFrontier(
  work: Work,
  id: string,
  earlier: string[],
): Promise<void> {
  const frontier = await work.next(earlier);
  if (frontier.some((item) => item.id === id)) return;
  const item = (await work.status()).find((candidate) => candidate.id === id);
  throw new PipelineError(
    `${id} is not in the frontier: ${reasonOutside(item, earlier)}. Start a run of a story or bug that next lists, or list its blockers before it.`,
  );
}

function reasonOutside(
  item: ItemStatus | undefined,
  earlier: string[],
): string {
  if (item === undefined) return "no work item has this id";
  if (item.delivery !== "open") return `it is ${item.delivery}`;
  const blockers = item.blocked.filter((blocker) => !earlier.includes(blocker));
  if (blockers.length > 0) return `it is blocked by ${blockers.join(", ")}`;
  if (item.disposition !== null) return `it is marked ${item.disposition}`;
  return "the frontier leaves it out";
}

type Launch = {
  commands: RunHook[];
  pipeline: Pipeline;
  prepareWorktree?: (path: string) => Promise<void>;
  items: NonEmpty<{ content: ItemContent; steps: Step[] }>;
  worktree: boolean;
  checkout: Checkout;
  /** The canaries running at the start, whose versions the run's record keeps per task. */
  canaries: Canary[];
  /** What the start set in place of the pipeline's own, which the run's record keeps. */
  setups: RunSetups;
};

/** Whether a verify step reviews the item: it gets one. */
function isReviewed({ steps }: PlannedItem): boolean {
  return steps.some((step) => step.kind === "verify");
}

/**
 * Who merges a run in its own worktree whose every item is verified, without the user: advance, or
 * the coordinator through the mapped merge skill; null when the user merges.
 */
function autoMergeOf(
  run: { pipeline: Pipeline; worktree: boolean; reviewed: boolean },
  skills: SkillMap,
): "advance" | "skill" | null {
  if (!run.worktree || run.pipeline.merge !== "auto" || !run.reviewed)
    return null;
  return skills.merge === undefined ? "advance" : "skill";
}

/**
 * The mapped coordinate skill in the syntax of the pipeline's coordinator agent.
 */
function coordinatorSkillsOf(
  pipeline: Pipeline,
  skills: SkillMap,
  runner: Pick<Runner, "defaultAgent">,
  agents: Pick<AgentCatalog, "skillInvocation">,
): CoordinatorSkills {
  const invoke = (skill: string) =>
    agents.skillInvocation(
      pipeline.coordinator.agent ?? runner.defaultAgent,
      skill,
    );
  const { coordinate } = skills;
  return {
    coordinate: coordinate === undefined ? null : invoke(coordinate),
  };
}

async function launch(
  dependencies: RunsDependencies,
  {
    pipeline,
    commands,
    items: planned,
    worktree,
    checkout,
    canaries,
    setups,
    prepareWorktree,
  }: Launch,
): Promise<StartedRun> {
  const { settings, runner, checkouts } = dependencies;
  const context = await settings.context();
  const items = mapItems(planned, ({ content }) => content);
  const tasks = plannedSteps(
    planned,
    context,
    dependencies.cli,
    runner,
    dependencies.agents,
  );
  const ids = mapItems(items, ({ id }) => id);
  const [first] = items;
  const created = await runner.create({
    items: ids,
    objective: objectiveOf(items),
    place: worktree
      ? { kind: "worktree", base: checkout.branch }
      : { kind: "checkout", ...checkout },
    tasks: tasks.map(({ task }) => task),
  });
  if (worktree && prepareWorktree !== undefined)
    await prepareWorktree(created.worktree.path);
  const reviewed = planned.filter(isReviewed).map(({ content }) => content);
  if (reviewed.length > 0) {
    await requireReviewIn(dependencies, created.worktree.path, reviewed);
  }
  const made = withTaskIds(tasks, created.tasks);
  const startCoordinator = () =>
    runner.startCoordinator({
      runId: created.runId,
      worktree: created.worktree.path,
      ...pipeline.coordinator,
      brief: coordinatorBriefOf({
        pipeline,
        runId: created.runId,
        place: { ...created.worktree, isWorktree: worktree },
        items: planned.map((item) => ({
          id: item.content.id,
          title: item.content.title,
          reviewed: isReviewed(item),
        })),
        tasks: made,
        cli: dependencies.cli,
        waitForHooks: commands.some((hook) => hook.wait === true),
        reportQuestions: commands.some((hook) => hook.on === "user.needed"),
        waitInstruction: runner.coordinatorWait(
          `${dependencies.cli} run wait ${shellWord(created.runId)} --json`,
        ),
        language: context.language,
        autoMerge: autoMergeOf(
          { pipeline, worktree, reviewed: planned.every(isReviewed) },
          context.skills,
        ),
        skills: coordinatorSkillsOf(
          pipeline,
          context.skills,
          runner,
          dependencies.agents,
        ),
      }),
    });
  const place = {
    branch: created.worktree.branch,
    base: checkout.branch,
    merge: pipeline.merge,
  };
  const folder = created.worktree.path;
  const plan = { ...place, folder, commands, lastItem: ids.at(-1) ?? ids[0] };
  const starts = commands.filter((hook) => hook.on === "run.started");
  const start = async () => {
    const coordinator = await startCoordinator();
    await asRefusal(
      checkouts.record({
        ...(commands.length === 0 ? {} : { hooks: plan }),
        runId: created.runId,
        checkout: checkout.path,
        coordinator: coordinator.handle,
        branches: worktree
          ? { run: created.worktree.branch, base: checkout.branch }
          : null,
        buildTasks: made
          .filter(({ step }) => step.kind === "build")
          .map(({ taskId, item }) => ({ taskId, item, start: null })),
        canaryTasks: made.flatMap(
          ({ step, item, taskId }) =>
            canaryTaskOf({ step: step.id, item, taskId }, canaries) ?? [],
        ),
        setups,
        start: {
          runner: runner.name,
          items: [...ids],
          pipeline: pipeline.name,
          started: new Date().toISOString(),
        },
      }),
    );
    if (dependencies.hooks && starts.length > 0) {
      const commit = await asRefusal(dependencies.hooks.head(folder));
      await dependencies.hooks.start(
        folder,
        { ...place, event: "run.started", run: created.runId, commit },
        starts,
      );
    }
    return coordinator;
  };
  const coordinator =
    dependencies.hooks && starts.some((hook) => hook.wait)
      ? await asRefusal(dependencies.hooks.duringStart(created.runId, start))
      : await start();
  return {
    story: first.id,
    stories: ids,
    pipeline: pipeline.name,
    runId: created.runId,
    worktree: created.worktree,
    tasks: made.map(startedTask),
    coordinator,
  };
}

/** One run without a worktree works in a checkout at a time. */
async function requireIdleCheckout(
  { runner, checkouts }: RunsDependencies,
  path: string,
): Promise<void> {
  const here = (await asRefusal(checkouts.records())).filter(
    (run) => run.branches === null && run.checkout === path,
  );
  for (const run of here) {
    if ((await workingTasksOf(runner, run)).length > 0) {
      throw new PipelineError(
        `The run ${run.runId} still works in ${path} without a worktree. Wait until it finished, close its coordinator's terminal, or start with a worktree.`,
      );
    }
  }
}

/** Writes `review: required` into each item where the run works and commits those files. */
async function requireReviewIn(
  { workAt }: RunsDependencies,
  folder: string,
  items: ItemContent[],
): Promise<void> {
  const work = await workAt(folder);
  for (const item of items) await work.requireReview(item.id);
  const ids = items.map((item) => item.id);
  await asRefusal(work.commit(ids, `Require review of ${ids.join(", ")}`));
}

type MadeTask = PlannedStep & { taskId: string };

function withTaskIds(
  planned: PlannedStep[],
  created: CreatedTask[],
): MadeTask[] {
  return planned.map((step, index) => {
    const made = created[index];
    if (made === undefined || made.key !== step.task.key) {
      throw new Error(
        `The runner created no task for "${step.task.key}" at position ${index + 1} of the plan. The runner must create every task in the order of the plan.`,
      );
    }
    return { ...step, taskId: made.taskId };
  });
}

function startedTask({ step, item, task, taskId }: MadeTask): StartedTask {
  return { step: step.id, title: task.title, taskId, story: item };
}
