import type { DeferredRun } from "../pipeline.contract/index.ts";
import type { RunTask, StoryRun } from "../runner.contract/index.ts";
import type { Criterion, ItemContent } from "../work.contract/index.ts";
import {
  fixRoundsOf,
  latestRoundOf,
  openCriteriaOf,
  requireRun,
} from "./advance.ts";
import type { RunsDependencies } from "./runs.ts";

type DeferredItem = {
  item: ItemContent;
  run: StoryRun;
  rounds: number;
  roundLimit: number;
};

export async function deferRun(
  { work, pipelines, runner, reports }: RunsDependencies,
  story: string,
  pipelineName: string,
): Promise<DeferredRun> {
  const pipeline = await pipelines.pipeline(pipelineName);
  const item = await work.content(story);
  const run = await requireRun(runner, story);
  const rounds = latestRoundOf(run, story);
  const findings = await reports.load(story);
  const report = await reports.save(
    story,
    withEndReport(findings, {
      item,
      run,
      rounds,
      roundLimit: fixRoundsOf(pipeline),
    }),
  );
  return { story, runId: run.runId, rounds, report };
}

const endHeading = "## Deferred run";

/** The verifier's findings, then the end report; an earlier end report gives way to this one. */
function withEndReport(report: string | null, state: DeferredItem): string {
  const before =
    report === null
      ? `# Run report of ${state.item.id}`
      : (report.split(`\n${endHeading}`)[0] as string).trimEnd();
  return `${before}\n\n${endReportOf(state)}`;
}

function endReportOf({ item, run, rounds, roundLimit }: DeferredItem): string {
  const criteria = openCriteriaOf(item).flatMap(criterionLines);
  return [
    endHeading,
    "",
    item.title,
    "",
    `- Run: ${run.runId}`,
    `- Fix rounds: ${rounds} of ${roundLimit}`,
    "",
    "### Open criteria",
    "",
    ...(criteria.length === 0 ? ["(none)"] : criteria),
    "",
    "### Tasks",
    "",
    ...run.tasks.map(taskLine),
    "",
  ].join("\n");
}

const unmetPrefix = "- unmet:";

/** The criterion and the `unmet` line the verifier wrote below it (docs/domain-model.md). */
function criterionLines(criterion: Criterion): string[] {
  const unmet = criterion.notes.find((note) => note.startsWith(unmetPrefix));
  return [
    `- [ ] ${criterion.text}`,
    `  ${unmet ?? "- no unmet line recorded"}`,
  ];
}

function taskLine(task: RunTask): string {
  return `- ${task.taskId} ${task.title} (${task.state})`;
}
