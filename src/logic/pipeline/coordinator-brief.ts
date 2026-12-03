import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import type { AgentSetup, Pipeline } from "../pipeline.contract/index.ts";
import { inLanguage } from "./brief.ts";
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
  /** How the coordinator writes its own handle in a shell command (Runner.ownHandleInShell). */
  ownHandle: string;
  /** The command that calls the CLI, as the host gives it. */
  cli: string;
  language: string | null;
  autoMerge: boolean;
};

export function coordinatorBriefOf(input: CoordinatorBriefInput): string {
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
    ].join("\n"),
    input.language,
  );
}

const questionLine =
  "For any question to the user, present only the decision and its answers in this terminal. Name the item's title, the exact open criteria (or say none remain), and any relevant findings in plain language. Keep run mechanics out of the question and wait for the answer.";

function coordinatorInstructions({
  pipeline,
  items,
  ownHandle,
  cli,
  autoMerge,
}: CoordinatorBriefInput): string[] {
  const reviewed = items.some((item) => item.reviewed);
  const completion = reviewed
    ? "An item is done on `done` from advance, or after all its tasks if it has no verify step."
    : "An item is done after all its tasks.";
  const work = `Start ready tasks for the current item as workers with their listed settings. ${completion} Then go to the next item or end the run after the last item. On inbox notices, run the printed check command by itself.`;
  const [first, ...rest] = items;
  const single = first !== undefined && rest.length === 0;
  const id = single ? first.id : "<id>";
  const argument = single ? shellWord(id) : "<id>";
  const options = `--pipeline ${shellWord(pipeline.name)}`;
  const idHint = single
    ? ""
    : " with that item's id, quoting ids that start with #";
  const defer = `When the user chooses to defer, stop work on the item, run \`${cli} run defer ${argument} ${options}\`${idHint}, then end the run.`;
  if (!reviewed) return [work, `${questionLine} ${defer}`];
  const advance = `${cli} run advance ${argument} ${options} --from ${ownHandle} --json`;
  return [
    work,
    `After each verify task, run \`${advance}\`${idHint}.`,
    `On \`tasks_open\`${pipeline.fix === null ? "" : " or `round_open`"}, wait for the remaining tasks, then advance again.${pipeline.fix === null ? "" : ` On \`fix_round\`, start the added tasks when ready: fix uses ${setupText(pipeline.fix)}, checks use their original step settings.`}${autoMerge ? " The last successful advance merges the branch. Show any merge error to the user." : ""}`,
    `${questionLine} ${pipeline.fix === null ? noFixDecision(id) : fixDecision(id)} ${defer}`,
  ];
}

function fixDecision(id: string): string {
  return `On \`no_progress\` or \`limit_reached\`, take the open criteria from advance and findings from \`${runReportOf(id)}\`. For \`no_progress\`, offer to provide evidence, record your own verdict, or defer the item. For \`limit_reached\`, offer to stop or defer the item. End the run after stopping or when the user has recorded their evidence or verdict.`;
}

function noFixDecision(id: string): string {
  return `On \`limit_reached\`, take the open criteria from advance and findings from \`${runReportOf(id)}\`, and offer to stop or defer the item. End the run after stopping.`;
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
