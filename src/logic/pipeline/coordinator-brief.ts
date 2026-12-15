import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import type { AgentSetup, Pipeline } from "../pipeline.contract/index.ts";
import { inLanguage } from "./brief-texts.ts";
import type { PlannedStep } from "./plan.ts";
import { shellWord } from "./shell-word.ts";

type CoordinatorBriefInput = {
  pipeline: Pipeline;
  runId: string;
  /** Where the run works. */
  place: { path: string; branch: string; isWorktree: boolean };
  /** In the order the run works them; `reviewed`: a verify task judges the item. */
  items: { id: string; title: string; reviewed: boolean }[];
  /** The run's tasks with the runner's ids, in the order of the plan. */
  tasks: (PlannedStep & { taskId: string })[];
  /** The command that calls the CLI, as the host gives it. */
  cli: string;
  waitInstruction: string;
  language: string | null;
  /**
   * Who merges the run's branch after its last successful advance without the user: advance
   * itself, or the coordinator through the merge skill that advance names; null leaves it to the user.
   */
  autoMerge: "advance" | "skill" | null;
  skills: CoordinatorSkills;
};

/** The skills the coordinator starts, each as its invocation in the coordinator agent's syntax. */
export type CoordinatorSkills = {
  /** Starts the brief; null leaves the brief as it is. */
  coordinate: string | null;
  /** Started after the last item with the run's branch, `base` and item ids; null starts none. */
  deliver: { invocation: string; base: string } | null;
};

/**
 * The coordinator's brief in the project's language; with a coordinate skill, its invocation is the
 * first line, as in a step's brief, and the coordinator takes the rest as its arguments.
 */
export function coordinatorBriefOf(input: CoordinatorBriefInput): string {
  const brief = runBriefOf(input);
  const { coordinate } = input.skills;
  return coordinate === null ? brief : `${coordinate}\n\n${brief}`;
}

function runBriefOf(input: CoordinatorBriefInput): string {
  const { place, items, tasks } = input;
  return inLanguage(
    [
      `Coordinate ${input.runId} in ${place.isWorktree ? "worktree" : "checkout"} ${place.path} on branch ${place.branch}. Work through the items in order:`,
      ...items.map(({ id, title }) => {
        const itemTasks = tasks
          .filter((task) => task.item === id)
          .map((task) => taskText(task, tasks));
        return `- ${id}: ${title}. Tasks: ${itemTasks.join("; ")}.`;
      }),
      ...coordinatorInstructions(input),
      ...deliverInstructions(input),
    ].join("\n"),
    input.language,
  );
}

const questionLine =
  "For any question to the user, present only the decision and its answers in this terminal. Name the item's title, the exact open criteria (or say none remain), and any relevant findings in plain language. Keep run mechanics out of the question and wait for the answer.";

function coordinatorInstructions({
  pipeline,
  runId,
  items,
  cli,
  waitInstruction,
  autoMerge,
}: CoordinatorBriefInput): string[] {
  const reviewed = items.some((item) => item.reviewed);
  const completion = reviewed
    ? "An item is done on `done` from advance, or after all its tasks if it has no verify step."
    : "An item is done after all its tasks.";
  const work = `${taskCommands(cli, runId, waitInstruction)} ${completion} Then go to the next item or end the run after the last item.`;
  const [first, ...rest] = items;
  const single = first !== undefined && rest.length === 0;
  const id = single ? first.id : "<id>";
  const argument = single ? shellWord(id) : "<id>";
  const options = `--pipeline ${shellWord(pipeline.name)}`;
  const idHint = single
    ? ""
    : " with that item's id, quoting ids that start with #";
  const scope = `--run ${shellWord(runId)}`;
  const defer = `When the user chooses to defer, stop work on the item, run \`${cli} run defer ${argument} ${options} ${scope}\`${idHint}, then end the run.`;
  const finish = `${cli} run finish ${argument} ${shellWord(runId)}`;
  const completed = items.some((item) => !item.reviewed)
    ? [
        `When all tasks of an item without a verify step completed, run \`${finish} tasks_completed ${options}\`${idHint} before moving to the next item or ending the run.`,
      ]
    : [];
  const news = workerNews(cli, runId);
  if (!reviewed) return [work, news, ...completed, `${questionLine} ${defer}`];
  const advance = `${cli} run advance ${argument} ${options} --json ${scope}`;
  const stop = `When the user chooses to stop or has recorded their evidence or verdict at a decision point, run \`${finish} stopped ${options}\`${idHint}, then end the run.`;
  return [
    work,
    news,
    ...completed,
    `After each verify task, run \`${advance}\`${idHint}.`,
    `On \`tasks_open\`${pipeline.fix === null ? "" : " or `round_open`"}, wait for the remaining tasks, then advance again.${pipeline.fix === null ? "" : ` On \`fix_round\`, start the added tasks when ready: fix uses ${setupText(pipeline.fix)}, checks use their original step settings.`}${autoMerge === null ? "" : autoMergeText[autoMerge]}`,
    `${questionLine} ${pipeline.fix === null ? noFixDecision(id) : fixDecision(id, argument, cli)} ${stop} ${defer}`,
  ];
}

// The coordinator works the task graph through the CLI alone, so the brief holds for every runner
// (story exchangeable-runner/050-briefs-speak-oxo).
function taskCommands(
  cli: string,
  runId: string,
  waitInstruction: string,
): string {
  const run = shellWord(runId);
  return `Work the tasks with these \`run\` commands only: list the ready ones with \`${cli} run ready ${run} --json\` and start each ready task of the current item with \`${cli} run dispatch ${run} <task> --json\`, adding \`--agent\`, \`--model\` and \`--effort\` for the settings listed with it. ${waitInstruction} On \`finished\`, advance after a verify task or list ready tasks again to start its dependents.`;
}

function workerNews(cli: string, runId: string): string {
  return `On \`asking\`, answer with \`${cli} run answer ${shellWord(runId)} <questionId> "<answer>"\`, asking the user first when the answer needs their decision. On \`failed\` or \`blocked\`, show the summary and reason to the user and wait for their decision.`;
}

const autoMergeText = {
  advance:
    " The last successful advance merges the branch. Show any merge error to the user.",
  skill:
    " The last successful advance leaves the branch unmerged and names the merge skill with branch and base: start it as named and show its outcome to the user.",
} as const;

/** After the last item, the deliver skill with the run's branch, base and items, and its report. */
function deliverInstructions({
  place,
  items,
  skills,
}: CoordinatorBriefInput): string[] {
  if (skills.deliver === null) return [];
  const { invocation, base } = skills.deliver;
  const ids = items.map(({ id }) => id).join(" ");
  return [
    `After the last item, before ending the run, start the deliver skill: \`${invocation} branch ${place.branch} base ${base} items ${ids}\`.`,
    "Your last message of the run names whether the deliver skill ran and its outcome as the skill reports it.",
  ];
}

function fixDecision(id: string, argument: string, cli: string): string {
  return `On \`no_progress\` or \`limit_reached\`, take the open criteria from advance and findings from \`${runReportOf(id)}\`. For \`no_progress\`, offer to provide evidence, record your own verdict, stop, or defer the item. When the user approves the item against a standing \`changes\`, first repeat \`${cli} built ${argument} --sha <sha>\` with its stored build, then run \`${cli} verified ${argument} --by <user>\`. For \`limit_reached\`, offer to stop or defer the item.`;
}

function noFixDecision(id: string): string {
  return `On \`limit_reached\`, take the open criteria from advance and findings from \`${runReportOf(id)}\`, and offer to stop or defer the item.`;
}

/** A task with its settings; the kind only where the step's name hides it, deps only within its item, since the items run in order. */
function taskText(
  { step, item, task, taskId }: PlannedStep & { taskId: string },
  tasks: CoordinatorBriefInput["tasks"],
): string {
  const ownTitles = new Set(
    tasks
      .filter((other) => other.item === item)
      .map((other) => other.task.title),
  );
  const deps = task.deps.filter((dep) => ownTitles.has(dep));
  const after = deps.length === 0 ? "" : `; after ${deps.join(", ")}`;
  const kind = step.id === step.kind ? "" : `${step.kind} step, `;
  return `${taskId} ${step.id} (${kind}${setupText(step)}${after})`;
}

function setupText({ agent, model, effort }: AgentSetup): string {
  const settings = [
    agent === null ? null : `agent ${agent}`,
    model === null ? null : `model ${model}`,
    effort === null ? null : `effort ${effort}`,
  ].filter((setting) => setting !== null);
  return settings.length === 0
    ? "the runner's default agent"
    : settings.join(", ");
}
