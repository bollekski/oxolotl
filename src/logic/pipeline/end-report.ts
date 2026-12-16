import type { HookPlan } from "../../data/run-checkouts.contract/index.ts";
import { criterionLinePrefixes } from "../../data/work-store.contract/index.ts";
import {
  type DeferredRun,
  type Pipeline,
  PipelineError,
  type RunFinishReason,
} from "../pipeline.contract/index.ts";
import type {
  Measured,
  RunTask,
  StoryRun,
  TaskExecution,
} from "../runner.contract/index.ts";
import type { Criterion, ItemContent } from "../work.contract/index.ts";
import { canaryLines } from "./canary.ts";
import { changedTestsSection } from "./changed-tests.ts";
import { completedFeatures } from "./hook-events.ts";
import { asRefusal } from "./refusal.ts";
import { fixRoundsOf, latestRoundOf, requireRun } from "./run-progress.ts";
import type { RunsDependencies } from "./runs.ts";
import { stepNamed } from "./task-step.ts";

type EndReason = "done" | "deferred" | RunFinishReason;

const reasons: Record<EndReason, string> = {
  done: "run advance: done",
  tasks_completed: "All tasks completed without a verify step",
  stopped: "Stopped by the user at a decision point",
  deferred: "run defer",
};

export async function deferRun(
  dependencies: RunsDependencies,
  story: string,
  pipelineName: string,
  runId?: string,
): Promise<DeferredRun> {
  const pipeline = await dependencies.pipelines.pipeline(pipelineName);
  const item = await dependencies.work.content(story);
  const run = await requireRun(dependencies.runner, story, runId);
  const end = await saveEndReport(
    dependencies,
    item,
    pipeline,
    run,
    "deferred",
  );
  await end.notify();
  return end.result;
}

export async function finishRun(
  dependencies: RunsDependencies,
  story: string,
  pipelineName: string,
  runId: string,
  reason: RunFinishReason,
): Promise<DeferredRun> {
  const pipeline = await dependencies.pipelines.pipeline(pipelineName);
  const item = await dependencies.work.content(story);
  const run = await requireRun(dependencies.runner, story, runId);
  if (reason === "tasks_completed") {
    requireCompletedWithoutVerify(pipeline, runId, story, run.tasks);
  }
  const end = await saveEndReport(dependencies, item, pipeline, run, reason);
  await end.notify();
  return end.result;
}

function requireCompletedWithoutVerify(
  pipeline: Pipeline,
  runId: string,
  story: string,
  tasks: RunTask[],
): void {
  if (tasks.some(({ state }) => state !== "completed")) {
    throw new PipelineError(
      `The tasks of ${story} in ${runId} are not all completed. Finish them before recording completion.`,
    );
  }
  if (
    tasks.some(
      ({ title }) =>
        stepNamed(pipeline, title.slice(story.length + 1))?.kind !== "build",
    )
  ) {
    throw new PipelineError(
      `The tasks of ${story} in ${runId} are not all build steps of ${pipeline.name}. Check the pipeline and use run advance after verification.`,
    );
  }
}

export async function saveEndReport(
  {
    runner,
    reports,
    settings,
    checkouts,
    evolution,
    hooks,
    work,
  }: RunsDependencies,
  item: ItemContent,
  pipeline: Pipeline,
  run: StoryRun,
  reason: EndReason,
): Promise<{ result: DeferredRun; notify: () => Promise<void> }> {
  const rounds = latestRoundOf(run, item.id);
  const taskIds = run.tasks.map(({ taskId }) => taskId);
  const executions = await runner.taskExecutions(run.runId, taskIds);
  const findings = await reports.load(item.id);
  const points = (await asRefusal(checkouts.pointsOf(run.runId))).filter(
    (point) => point.item === item.id,
  );
  const canaries = await asRefusal(evolution.canaries());
  const record = await asRefusal(checkouts.recordOf(run.runId));
  const changedTests = await changedTestsSection(
    checkouts,
    (await settings.context()).tests,
    item,
    record?.buildTasks?.find((task) => task.item === item.id)?.start ?? null,
  );
  const report = await reports.save(
    item.id,
    withEndReport(
      findings,
      [
        "## End report",
        "",
        item.title,
        "",
        `- Run: ${run.runId}`,
        `- Ended by: ${reasons[reason]}`,
        `- Fix rounds: ${rounds} of ${fixRoundsOf(pipeline)}`,
        ...canaryLines(item.id, pipeline, run, record, canaries),
        "",
        "### Criteria",
        "",
        ...(item.criteria.length === 0
          ? ["(none)"]
          : item.criteria.flatMap(criterionLines)),
        "",
        "### Worker points",
        "",
        ...(points.length === 0
          ? ["(none)"]
          : points.map(({ kind, step, text, reason }) =>
              `- ${kind} (${step}): ${text} — ${reason}`.replace(
                /[\r\n]+/g,
                " ",
              ),
            )),
        "",
        ...changedTests,
        "",
        "### Tasks",
        "",
        ...run.tasks.map((task) =>
          taskLine(item.id, pipeline, task, executions.get(task.taskId)),
        ),
      ].join("\n"),
      item.id,
    ),
  );
  const result = { story: item.id, runId: run.runId, rounds, report };
  return {
    result,
    notify: () => notifyEnd(work, hooks, record?.hooks, result, reason),
  };
}

async function notifyEnd(
  work: RunsDependencies["work"],
  hooks: RunsDependencies["hooks"],
  plan: HookPlan | undefined,
  { story, runId, report }: DeferredRun,
  reason: EndReason,
) {
  if (!hooks || !plan) return;
  const { folder, branch, base, merge, lastItem, commands } = plan;
  const outcome =
    reason === "done" || reason === "tasks_completed" ? "completed" : reason;
  const common = {
    run: runId,
    item: story,
    branch,
    base,
    merge,
    commit: report.commit,
    outcome,
    report: report.file,
  } as const;
  async function emit(event: "item.ended" | "run.ended") {
    const matching = commands.filter((hook) => hook.on === event);
    if (matching.length > 0)
      await hooks?.start(folder, { event, ...common }, matching);
  }
  await emit("item.ended");
  const featureHooks = commands.filter(
    (hook) => hook.on === "feature.completed",
  );
  if (featureHooks.length && outcome === "completed") {
    for (const feature of completedFeatures(await work.status(), story)) {
      await hooks.start(
        folder,
        {
          event: "feature.completed",
          run: runId,
          branch,
          base,
          merge,
          commit: report.commit,
          feature,
        },
        featureHooks,
      );
    }
  }
  if (outcome !== "completed" || story === lastItem) await emit("run.ended");
}

const endReportStart = "<!-- end-report:start -->";
const endReportEnd = "<!-- end-report:end -->";
const previousReport =
  /^<!-- end-report:start -->\r?\n[\s\S]*?^<!-- end-report:end -->\r?\n?/m;
const legacyReport = /^## Deferred run\r?\n[\s\S]*?(?=^#{1,2} |(?![\s\S]))/m;

function withEndReport(
  current: string | null,
  endReport: string,
  id: string,
): string {
  const findings = (current ?? `# Run report of ${id}`)
    .replace(previousReport, "")
    .replace(legacyReport, "")
    .trimEnd();
  return `${findings}\n\n${endReportStart}\n${endReport}\n${endReportEnd}\n`;
}

function criterionLines(criterion: Criterion): string[] {
  return [
    `- [${criterion.ticked ? "x" : " "}] ${criterion.text}`,
    ...criterion.notes
      .filter((note) =>
        criterionLinePrefixes.some((prefix) =>
          note.trimStart().startsWith(`- ${prefix}:`),
        ),
      )
      .map((note) => `  ${note.trimStart()}`),
  ];
}

function taskLine(
  story: string,
  pipeline: Pipeline,
  task: RunTask,
  execution: TaskExecution | undefined,
): string {
  const label = `- ${task.taskId} ${task.title} (${task.state})`;
  const cache = [
    `Cache read: ${show(execution?.cacheReadTokens, tokens)}`,
    `Cache write: ${show(execution?.cacheWriteTokens, tokens)}`,
  ];
  if (execution === undefined && task.state === "open" && task.worker === null)
    return [label, ...cache].join(" | ");
  const step = task.title.slice(story.length + 1);
  const role =
    stepNamed(pipeline, step)?.kind ??
    unavailable("step is missing from the pipeline");
  return [
    label,
    `Step: ${step}`,
    `Role: ${role}`,
    `Agent: ${show(execution?.agent, String)}`,
    `Model: ${show(execution?.model, String)}`,
    `Effort: ${show(execution?.effort, String)}`,
    `Input: ${show(execution?.inputTokens, tokens)}`,
    `Output: ${show(execution?.outputTokens, tokens)}`,
    ...cache,
    `Cost: ${show(execution?.cost, ({ amount, currency }) => `${amount} ${currency}`)}`,
    `Duration: ${show(execution?.durationMs, (value) => `${value} ms`)}`,
    `User messages: ${show(execution?.userMessages, String)}`,
  ].join(" | ");
}

function tokens(value: number): string {
  return `${value} tokens`;
}

function show<Value>(
  value: Measured<Value> | undefined,
  format: (value: Value) => string,
): string {
  if (value === undefined)
    return unavailable("runner found no dispatch for the task");
  if (value !== null && typeof value === "object" && "unavailable" in value) {
    return unavailable(String(value.unavailable));
  }
  return format(value);
}

function unavailable(reason: string): string {
  return `not available (${reason})`;
}
