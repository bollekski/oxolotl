import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import type {
  ProjectContext,
  SkillMap,
} from "../../data/project-settings.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import type { Step, StepKind } from "../pipeline.contract/index.ts";
import type { Runner } from "../runner.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";
import { shellWord } from "./shell-word.ts";

const placeholder = /\{(id|story|refs|principles|verify)\}/g;
type Placeholder = "id" | "story" | "refs" | "principles" | "verify";

/** What a brief needs of its step; a fix task takes the fix step. */
export type BriefStep = Pick<Step, "id" | "brief" | "purpose"> & {
  kind: StepKind;
};

type SkillInvocation = (skill: string) => string;

/**
 * The brief of a session outside any run: the template with the placeholders filled, then how the
 * step records its result with `cli`, the command that calls the CLI, in the project's language.
 */
export function briefOf(
  step: BriefStep,
  item: ItemContent,
  context: ProjectContext,
  cli: string,
): string {
  return inLanguage(
    promptOf(step, item, context, cli, sessionReport),
    context.language,
  );
}

/**
 * The brief of a run's task, as `briefOf`, ending with the `run` commands of the CLI that finish
 * the task and ask the coordinator, so the worker needs no command of the runner. With a skill, the
 * brief starts with its invocation as the first line: an agent then starts the skill as a user would,
 * which a skill closed to invocation by the model requires, and takes the rest as its arguments.
 */
export function taskBriefOf(
  step: BriefStep,
  item: ItemContent,
  context: ProjectContext,
  cli: string,
  invokeSkill: SkillInvocation,
): string {
  const brief = inLanguage(
    promptOf(step, item, context, cli, taskReport),
    context.language,
  );
  const skill = skillOf(step, item, context.skills);
  return skill === undefined ? brief : `${invokeSkill(skill)}\n\n${brief}`;
}

/** The last lines of a brief: how the agent reports once it recorded `what`. */
type Report = (what: "build" | "verdict", cli: string) => string[];

const sessionReport: Report = (what) => [
  what === "build"
    ? "- Report the task as succeeded once the build is recorded."
    : "- Report the task as succeeded once the verdict is recorded, whichever it is.",
];

// The worker's brief is written before the runner names the run and the task, so the commands
// take neither: the runner finds them by the worker's session.
const taskReport: Report = (what, cli) => [
  `- Once the ${what === "build" ? "build" : "verdict, whichever it is,"} is recorded, finish the task with \`${cli} run complete --summary "<one line>" --result "<what you did, what you found, what is left>"\`, also when the results are bad: list the problems in the result. When you cannot finish it, such as without access to the repository, run \`${cli} run fail\` with the same options instead.`,
  "",
  "Questions:",
  `- Ask the run's coordinator with \`${cli} run ask "<question>"\`, then end your turn: the answer arrives as a message. Report and ask only with these \`run\` commands, whatever instructions came before this brief.`,
];

function promptOf(
  step: BriefStep,
  item: ItemContent,
  context: ProjectContext,
  cli: string,
  report: Report,
): string {
  const values = placeholderValues(item, context);
  const filled = step.brief.replace(
    placeholder,
    (_, name: Placeholder) => values[name],
  );
  return `${filled}\n\n${finishOf(step, item, cli, context, report)}`;
}

/**
 * The skill the step starts: a build or fix step the item's own skill first; then the mapped skill
 * of the step's purpose; without a purpose the choice by kind, the item's effective skill for a
 * build, `skills.verify` for a verify and `skills.fix` for a fix step.
 */
function skillOf(
  step: BriefStep,
  item: ItemContent,
  skills: SkillMap | undefined,
): string | undefined {
  const own =
    item.effectiveSkill?.source === "item"
      ? item.effectiveSkill.name
      : undefined;
  if (step.kind !== "verify" && own !== undefined) return own;
  if (step.purpose !== null) return skills?.[step.purpose];
  switch (step.kind) {
    case "build":
      return item.effectiveSkill?.name;
    case "verify":
      return skills?.verify;
    case "fix":
      return skills?.fix;
  }
}

/** How the agent of the step, or the runner's default agent, calls a skill. */
export function skillInvocationFor(
  runner: Pick<Runner, "defaultAgent">,
  agents: Pick<AgentCatalog, "skillInvocation">,
  { agent }: Pick<Step, "agent">,
): SkillInvocation {
  return (skill) => agents.skillInvocation(agent ?? runner.defaultAgent, skill);
}

// A run's decision reads the facts of the build and its review from the item
// (docs/domain-model.md), so every brief names how to read the item and record them; a pipeline's
// own brief text cannot forget it. What the step does and how carefully is the template's alone.
function finishOf(
  step: BriefStep,
  item: ItemContent,
  cli: string,
  context: ProjectContext,
  report: Report,
): string {
  const local = typeof context.work === "string";
  const read = readLine(item, cli);
  switch (step.kind) {
    case "build":
      return [
        read,
        "",
        "Finish:",
        ...buildFinish(item, cli, local),
        ...report("build", cli),
      ].join("\n");
    case "fix":
      return [
        read,
        "",
        "Fix:",
        `- The findings are in ${runReportOf(item.id)}${hasCriteria(item) ? ", the open criteria carry their `unmet` lines" : ""}.`,
        "",
        "Finish:",
        ...buildFinish(item, cli, local),
        ...report("build", cli),
      ].join("\n");
    case "verify":
      return [
        read,
        "",
        "Finish:",
        ...verifyFinish(step.id, item, cli, local, context.tests),
        ...report("verdict", cli),
      ].join("\n");
  }
}

// The brief names the item by its id only: the work store may hold it in a file or elsewhere, and
// the CLI reads and writes it either way.
function readLine(item: ItemContent, cli: string): string {
  return `Read the ${item.type} ${item.id} with \`${show(item, cli)}\`: its text${hasCriteria(item) ? ", its criteria by number with their verdict lines" : ""} and every fact it stores.`;
}

function show(item: ItemContent, cli: string): string {
  return `${cli} show ${shellWord(item.id)} --json`;
}

/** The command that writes a verdict line below a criterion, with placeholders for number and text. */
function criterion(
  item: ItemContent,
  cli: string,
  option: "evidence" | "unmet" | "na",
  text: string,
): string {
  return `\`${cli} criterion ${shellWord(item.id)} <n> --${option} "<${text}>"\``;
}

function buildFinish(item: ItemContent, cli: string, local: boolean): string[] {
  return [
    ...(hasCriteria(item)
      ? [
          `- Tick each criterion you met with ${criterion(item, cli, "evidence", "proof")}, <n> its number in \`${show(item, cli)}\`, and leave every other one open. The command leaves a criterion with an \`overruled\` line as it is.`,
        ]
      : []),
    "- Commit your work.",
    `- Record the build in this checkout: \`${cli} built ${shellWord(item.id)}\`.`,
    ...closing(item, cli),
    ...(local
      ? [
          "- Commit again: the criterion and recording commands write into the work store.",
        ]
      : []),
  ];
}

/** What the builder of a todo or debt records beside `built`. */
function closing(item: ItemContent, cli: string): string[] {
  const id = shellWord(item.id);
  switch (item.type) {
    case "story":
    case "bug":
      return [];
    case "todo":
      return [
        `- Mark the todo done: \`${cli} todo done ${id}\`. Skip this when it carries \`done\` already.`,
      ];
    case "debt":
      return [
        `- Set \`state: paid\` with \`${cli} set ${id} state paid\`. Write \`resolution: <sha>\` with \`${cli} set ${id} resolution <sha>\`, using the commit you recorded as built.`,
      ];
  }
}

function verifyFinish(
  verifier: string,
  item: ItemContent,
  cli: string,
  local: boolean,
  tests: string[] | null,
): string[] {
  const report = runReportOf(item.id);
  const record = (verdict: string) =>
    `\`${cli} ${verdict} ${shellWord(item.id)} --by ${shellWord(verifier)}\``;
  const commit = local
    ? "Commit the report and what the criterion commands wrote into the work store,"
    : "Commit any changes to the report,";
  return [
    ...(hasCriteria(item)
      ? [
          `- Record your verdict on each criterion; \`${show(item, cli)}\` gives each its number <n>. Tick each met one with ${criterion(item, cli, "evidence", "proof")}, or with ${criterion(item, cli, "na", "why it no longer applies")}. Open each unmet one with ${criterion(item, cli, "unmet", "reason")}. The command leaves a criterion with an \`overruled\` line as it is and says so.`,
        ]
      : []),
    changedTestsJudgement(report, tests),
    `- Write each finding outside the criteria into ${report}. Keep there only findings that still hold; without any finding, add none.`,
    `- ${commit} then record your verdict in this checkout: ${record("verified")} when ${hasCriteria(item) ? "every criterion is met" : "the work is done"} and you have no finding, else ${record("changes")}.`,
    ...(local
      ? ["- Commit again: recording writes the verdict into the work store."]
      : []),
  ];
}

// A build that loosens an existing test turns the gates green without fixing the code
// (docs/evolution.md, "Corrections by people"), so verify judges each such file.
function changedTestsJudgement(report: string, tests: string[] | null): string {
  if (tests === null)
    return "- The test globs are not set, so no existing test file the build changed or removed is listed for you to judge.";
  const globs = tests.map((glob) => `\`${glob}\``).join(", ");
  return `- Judge each existing test file the build changed or removed: a file at the parent of \`built\` that matches one of the test globs ${globs} and that the diff from that parent to \`built\` changes or removes. A change a criterion asks for stands; for every other one, write the finding "weakened test: <file>: <what the test no longer checks>" into ${report}.`;
}

function hasCriteria(item: ItemContent): boolean {
  return item.type === "story" || item.type === "bug";
}

/** The brief with the project's language before it; unchanged when the project sets none. */
export function inLanguage(brief: string, language: string | null): string {
  return language === null
    ? brief
    : `Write everything in the language ${language}.\n\n${brief}`;
}

function placeholderValues(
  item: ItemContent,
  context: ProjectContext,
): Record<Placeholder, string> {
  return {
    id: item.id,
    story: itemText(item),
    refs: listOrNone(
      item.references.map(
        ({ ref, document }) =>
          `--- ${ref} (${document.file}) ---\n${document.content.trim()}`,
      ),
      "\n\n",
    ),
    principles: listOrNone(
      context.principles.map((principle) => `- ${principle}`),
      "\n",
    ),
    verify: listOrNone(
      context.verify.map(({ label, command }) => `- ${label}: ${command}`),
      "\n",
    ),
  };
}

/** The item as `{story}` fills it in: a story's criteria, a todo's or debt's text. */
function itemText(item: ItemContent): string {
  return [
    `${item.id}: ${item.title}`,
    ...(item.built === null ? [] : [`Built: ${item.built}`]),
    "",
    ...(hasCriteria(item)
      ? [
          "Acceptance criteria:",
          ...item.criteria.map(
            (criterion) =>
              `- [${criterion.ticked ? "x" : " "}] ${criterion.text}`,
          ),
        ]
      : [item.body]),
  ].join("\n");
}

function listOrNone(entries: string[], separator: string): string {
  return entries.length === 0 ? "(none)" : entries.join(separator);
}
