import type { AgentSetup, Pipeline } from "../pipeline.contract/index.ts";
import {
  advanceAfterVerify,
  approveAgainstChanges,
  autoMergeText,
  type CoordinatorCommands,
  coordinatorHeader,
  deferItem,
  deliverRun,
  findingsPlace,
  finishUnverified,
  inLanguage,
  itemDone,
  itemPlaceholder,
  lines,
  nextItem,
  offerOnLimit,
  offerOnNoProgress,
  reportQuestion,
  sentences,
  startFixRound,
  startTasks,
  stopRun,
  tasksOpen,
  userQuestion,
  workerNews,
} from "./brief-texts.ts";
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
  reportQuestions: boolean;
  waitForHooks: boolean;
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
  const { runId, place, items, tasks, language } = input;
  const { deliver } = input.skills;
  const ids = items.map(({ id }) => id);
  const brief = lines(
    coordinatorHeader(runId, place),
    ...items.map((item) => itemLine(item, tasks)),
    instructionsOf(input),
    deliver !== null && deliverRun(deliver, place.branch, ids),
  );
  return inLanguage(brief, language);
}

function instructionsOf(input: CoordinatorBriefInput): string {
  const { items, waitInstruction } = input;
  const commands = commandsOf(input);
  const someReviewed = items.some(({ reviewed }) => reviewed);
  const allReviewed = items.every(({ reviewed }) => reviewed);
  return lines(
    sentences(
      startTasks(commands),
      waitInstruction,
      itemDoneText(someReviewed, allReviewed),
      nextItem,
      commands.onlyItem === null && itemPlaceholder,
    ),
    input.waitForHooks &&
      `Before the first dispatch, after receiving worker news or any transition command (dispatch, advance, finish, defer, needs-user or merge), and before ending the session, repeat \`${input.cli} run wait-hooks ${shellWord(input.runId)} --json\` until it returns \`pending: false\`, then continue regardless of action outcomes.`,
    workerNews(commands),
    !allReviewed && finishUnverified(commands),
    someReviewed && advanceAfterVerify(commands),
    someReviewed && advanceOutcomes(input),
    sentences(
      input.reportQuestions && reportQuestion(commands),
      userQuestion,
      someReviewed && userDecisions(input, commands),
      deferItem(commands),
    ),
  );
}

function commandsOf({
  cli,
  runId,
  pipeline,
  items,
}: CoordinatorBriefInput): CoordinatorCommands {
  const [first, ...rest] = items;
  return {
    cli,
    runId,
    pipeline: pipeline.name,
    onlyItem: first !== undefined && rest.length === 0 ? first.id : null,
  };
}

function itemDoneText(someReviewed: boolean, allReviewed: boolean): string {
  if (allReviewed) return itemDone.onAdvance;
  return someReviewed ? itemDone.onAdvanceOrTasks : itemDone.onTasks;
}

/** The outcomes of advance the coordinator handles alone, and the merge after the last one. */
function advanceOutcomes({
  pipeline: { fix },
  autoMerge,
}: CoordinatorBriefInput): string {
  return sentences(
    fix === null ? tasksOpen.withoutFix : tasksOpen.withFix,
    fix !== null && startFixRound(setupText(fix)),
    autoMerge !== null && autoMergeText[autoMerge],
  );
}

/** The outcomes of advance the user decides; only a fix round can end without progress. */
function userDecisions(
  { pipeline: { fix } }: CoordinatorBriefInput,
  commands: CoordinatorCommands,
): string {
  return sentences(
    fix !== null && offerOnNoProgress,
    offerOnLimit,
    findingsPlace(commands),
    fix !== null && approveAgainstChanges(commands),
    stopRun(commands),
  );
}

function itemLine(
  { id, title }: CoordinatorBriefInput["items"][number],
  tasks: CoordinatorBriefInput["tasks"],
): string {
  const itemTasks = tasks
    .filter((task) => task.item === id)
    .map((task) => taskText(task, tasks));
  return `- ${id}: ${title}. Tasks: ${itemTasks.join("; ")}.`;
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
