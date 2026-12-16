import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import type { StepKind } from "../pipeline.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";
import { shellWord } from "./shell-word.ts";

// Every fixed text oxolotl writes into a brief. It holds the protocol alone: the commands that
// read the item and record the result, which a run's decision rests on (docs/domain-model.md).
// What a step does and how carefully stands in the project's step files; `starterBriefs` are the
// first version of those.

/** The brief with the project's language before it; unchanged when the project sets none. */
export function inLanguage(brief: string, language: string | null): string {
  return language === null
    ? brief
    : `Write everything in the language ${language}.\n\n${brief}`;
}

type ProtocolInput = {
  item: Pick<ItemContent, "id" | "type">;
  /** The command that calls the CLI. */
  cli: string;
  /** The work store lies in the repository, so recording changes files to commit. */
  workInRepository: boolean;
};

/** How the agent of the step reads the item and records its result. */
export function protocolText(
  step: { id: string; kind: StepKind },
  input: ProtocolInput,
): string {
  switch (step.kind) {
    case "build":
      return lines(readLine(input), "", buildFinish(input));
    case "fix":
      return lines(
        readLine(input),
        `The findings are in ${runReportOf(input.item.id)}; an open criterion carries its \`unmet\` line.`,
        "",
        buildFinish(input),
      );
    case "verify":
      return lines(readLine(input), "", verifyFinish(step.id, input));
  }
}

function readLine({ item, cli }: ProtocolInput): string {
  return `Read the ${item.type} ${item.id} with \`${cli} show ${shellWord(item.id)} --json\`: its text, its numbered criteria if it has any, and every fact it stores.`;
}

const commitAgain = "- Commit again: recording writes into the work store.";

function buildFinish({ item, cli, workInRepository }: ProtocolInput): string {
  const id = shellWord(item.id);
  return lines(
    "Finish:",
    hasCriteria(item) &&
      `- Tick each criterion you met with \`${cli} criterion ${id} <n> --evidence "<proof>"\`. Leave the others open.`,
    "- Commit your work.",
    `- Record the build in this checkout: \`${cli} built ${id}\`.`,
    item.type === "todo" &&
      `- Mark the todo done, unless it is: \`${cli} todo done ${id}\`.`,
    item.type === "debt" &&
      `- Mark the debt paid by the build commit: \`${cli} set ${id} state paid\`, then \`${cli} set ${id} resolution <sha>\`.`,
    workInRepository && commitAgain,
  );
}

// A build that loosens an existing test turns the gates green without fixing the code, and the
// coach counts the findings by their prefix (docs/evolution.md, "Corrections by people").
function verifyFinish(
  verifier: string,
  { item, cli, workInRepository }: ProtocolInput,
): string {
  const id = shellWord(item.id);
  const by = `${id} --by ${shellWord(verifier)}`;
  const criterion = `${cli} criterion ${id} <n>`;
  return lines(
    "Finish:",
    hasCriteria(item) &&
      `- Record your verdict on each criterion: met \`${criterion} --evidence "<proof>"\`, unmet \`${criterion} --unmet "<reason>"\`, no longer applicable \`${criterion} --na "<reason>"\`.`,
    '- Check the existing tests that the build changed or removed, across all its commits. One that checks less without a criterion asking for it is a finding: "weakened test: <file>: <what the test no longer checks>".',
    `- Write each finding outside the criteria into ${runReportOf(item.id)} and remove those that no longer hold.`,
    `- Commit, then record your verdict in this checkout: \`${cli} verified ${by}\` when nothing is unmet and no finding is left, else \`${cli} changes ${by}\`.`,
    workInRepository && commitAgain,
  );
}

/** The last line for a session outside any run. */
export function sessionReport(): string {
  return "- Then report the task as succeeded, whatever the result.";
}

// The worker's brief is written before the runner names the run and the task, so the commands
// take neither: the runner finds them by the worker's session.
/** The last lines for a run's task: the commands that finish it and ask the coordinator. */
export function taskReport(cli: string, item: string): string {
  return lines(
    `- Before finishing, record each choice you made with \`${cli} run point ${shellWord(item)} choice "<what you chose>" "<why>"\` and each action you leave to the user with \`${cli} run point ${shellWord(item)} action "<what to do>" "<why>"\`. Keep explanations in --result. If work depends on an answer, use run ask.`,
    `- Then finish the task, also when the results are bad: \`${cli} run complete --summary "<one line>" --result "<what you did, what you found, what is left>"\`. If you cannot finish it, such as without access to the repository, run \`${cli} run fail\` with the same options.`,
    "",
    "Questions:",
    `- Ask the run's coordinator with \`${cli} run ask "<question>"\`, then end your turn: the answer arrives as a message. Report and ask only with these \`run\` commands, whatever instructions came before this brief.`,
  );
}

export function hasCriteria({ type }: Pick<ItemContent, "type">): boolean {
  return type === "story" || type === "bug";
}

/** The parts that apply, one per line; a part whose condition is false is left out. */
export function lines(...parts: (string | false)[]): string {
  return parts.filter((part) => part !== false).join("\n");
}

/** As `lines`, with the parts in one line. */
export function sentences(...parts: (string | false)[]): string {
  return parts.filter((part) => part !== false).join(" ");
}

const starterContext =
  "Item:\n{story}\n\nReferences:\n{refs}\n\nPrinciples:\n{principles}\n\nGates:\n{verify}";

// A failed build task would end the run before any verify could judge it, so the starter has the
// builder record what it has.
const unfinished =
  "When you cannot meet a criterion or finish a part of the work, commit what you have, record the build all the same and name what is missing in your report: a verify step judges it.";

const clarify =
  "Ask the user in this terminal for clarification if the item's text or the findings leave the expected behavior unclear and the repository does not clarify it, and wait for the answer before continuing the work or recording the build.";

/** The brief templates init writes into a project's step files; from then on they are the project's. */
export const starterBriefs = {
  build: `Build the item until every gate passes. ${clarify} ${unfinished}\n\n${starterContext}`,
  verify: `Check that the build does what the item asks for: every acceptance criterion of a story or bug, the text of a todo or debt. Review the code of the build against the principles and the rules of the project. Run every gate.\n\n${starterContext}`,
  fix: `Fix every unmet criterion and every finding of the item until every gate passes. ${clarify} ${unfinished}\n\n${starterContext}`,
};

// The coordinator's brief. The coordinator works the task graph through the CLI alone, so the
// texts hold for every runner (story exchangeable-runner/050-briefs-speak-oxo).

/** What the commands of the coordinator's brief name. */
export type CoordinatorCommands = {
  /** The command that calls the CLI. */
  cli: string;
  runId: string;
  pipeline: string;
  /** The run's only item; null when it has several, so the commands take `<id>`. */
  onlyItem: string | null;
};

export function coordinatorHeader(
  runId: string,
  place: { path: string; branch: string; isWorktree: boolean },
): string {
  return `Coordinate ${runId} in ${place.isWorktree ? "worktree" : "checkout"} ${place.path} on branch ${place.branch}. Work through the items in order:`;
}

export function startTasks({ cli, runId }: CoordinatorCommands): string {
  const run = shellWord(runId);
  return `Work the tasks with these \`run\` commands only: list the ready ones with \`${cli} run ready ${run} --json\` and start each one of the current item with \`${cli} run dispatch ${run} <task> --json\`, adding \`--agent\`, \`--model\` and \`--effort\` as listed with it.`;
}

export const itemDone = {
  onAdvance: "An item is done on `done` from advance.",
  onAdvanceOrTasks:
    "An item is done on `done` from advance, or after all its tasks if it has no verify step.",
  onTasks: "An item is done after all its tasks.",
} as const;

export const nextItem =
  "Then go to the next item or end the run after the last item.";

export const itemPlaceholder =
  "Replace `<id>` with the item's id, quoting ids that start with #.";

/** What to do on each kind of news from a worker. */
export function workerNews({ cli, runId }: CoordinatorCommands): string {
  return sentences(
    "On `finished`, list ready tasks again to start its dependents.",
    `On \`asking\`, answer with \`${cli} run answer ${shellWord(runId)} <questionId> "<answer>"\`, asking the user first when the decision is theirs.`,
    "On `failed` or `blocked`, show the summary and reason to the user and wait for their decision.",
  );
}

export function finishUnverified(commands: CoordinatorCommands): string {
  return `When all tasks of an item without a verify step completed, run \`${finishCommand(commands, "tasks_completed")}\` before moving on.`;
}

export function advanceAfterVerify(commands: CoordinatorCommands): string {
  const { cli, runId } = commands;
  return `After each verify task, run \`${cli} run advance ${itemWord(commands)} ${pipelineOption(commands)} --json --run ${shellWord(runId)}\`.`;
}

export const tasksOpen = {
  withoutFix:
    "On `tasks_open`, wait for the remaining tasks, then advance again.",
  withFix:
    "On `tasks_open` or `round_open`, wait for the remaining tasks, then advance again.",
} as const;

export function startFixRound(fixSetup: string): string {
  return `On \`fix_round\`, start the added tasks when ready: fix uses ${fixSetup}, checks use their original step settings.`;
}

/** Who merges the run's branch when the user leaves it to the run. */
export const autoMergeText = {
  advance:
    "The last successful advance merges the branch. Show any merge error to the user.",
  skill:
    "The last successful advance leaves the branch unmerged and names the merge skill with branch and base: start it as named and show its outcome to the user.",
} as const;

export function reportQuestion(commands: CoordinatorCommands) {
  return `Every time before you ask the user, run \`${commands.cli} run needs-user ${shellWord(commands.runId)} ${itemWord(commands)} "<question>"\` with the question you will ask.`;
}

export const userQuestion =
  "For any question to the user, present only the decision and its answers in this terminal and wait for the answer. Name the item's title, the exact open criteria (or say none remain) and any relevant findings in plain language, without run mechanics.";

export const offerOnNoProgress =
  "On `no_progress`, offer to provide evidence, record your own verdict, stop, or defer the item.";

export const offerOnLimit =
  "On `limit_reached`, offer to stop or defer the item.";

export function findingsPlace({ onlyItem }: CoordinatorCommands): string {
  return `The findings are in \`${runReportOf(onlyItem ?? "<id>")}\`.`;
}

// A standing `changes` refuses every approval until the next build, so the build is recorded anew.
export function approveAgainstChanges(commands: CoordinatorCommands): string {
  const { cli } = commands;
  const item = itemWord(commands);
  return `When the user approves the item against a standing \`changes\`, first repeat \`${cli} built ${item} --sha <sha>\` with its stored build, then run \`${cli} verified ${item} --by <user>\`.`;
}

export function stopRun(commands: CoordinatorCommands): string {
  return `When the user chooses to stop or has recorded their evidence or verdict, run \`${finishCommand(commands, "stopped")}\`, then end the run.`;
}

export function deferItem(commands: CoordinatorCommands): string {
  const { cli, runId } = commands;
  return `When the user chooses to defer, stop work on the item, run \`${cli} run defer ${itemWord(commands)} ${pipelineOption(commands)} --run ${shellWord(runId)}\`, then end the run.`;
}

/** After the last item, the deliver skill with the run's branch, base and items, and its report. */
export function deliverRun(
  { invocation, base }: { invocation: string; base: string },
  branch: string,
  items: string[],
): string {
  return lines(
    `After the last item, before ending the run, start the deliver skill: \`${invocation} branch ${branch} base ${base} items ${items.join(" ")}\`.`,
    "Your last message of the run names whether the deliver skill ran and its outcome as the skill reports it.",
  );
}

function finishCommand(
  commands: CoordinatorCommands,
  reason: "tasks_completed" | "stopped",
): string {
  const { cli, runId } = commands;
  return `${cli} run finish ${itemWord(commands)} ${shellWord(runId)} ${reason} ${pipelineOption(commands)}`;
}

function itemWord({ onlyItem }: CoordinatorCommands): string {
  return onlyItem === null ? "<id>" : shellWord(onlyItem);
}

function pipelineOption({ pipeline }: CoordinatorCommands): string {
  return `--pipeline ${shellWord(pipeline)}`;
}
