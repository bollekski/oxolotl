import type { ProjectContext } from "../../data/project-settings.contract/index.ts";
import type { Step, StepKind } from "../pipeline.contract/index.ts";
import type { ItemContent } from "../work.contract/index.ts";
import {
  hasCriteria,
  inLanguage,
  protocolText,
  sessionReport,
  taskReport,
} from "./brief-texts.ts";
import { type SkillInvocation, skillOf } from "./step-skill.ts";

const placeholder = /\{(id|story|refs|principles|verify)\}/g;
type Placeholder = "id" | "story" | "refs" | "principles" | "verify";

/** What a brief needs of its step; a fix task takes the fix step. */
export type BriefStep = Pick<Step, "id" | "brief" | "purpose"> & {
  kind: StepKind;
};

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
    promptOf(step, item, context, cli, (command) =>
      taskReport(command, item.id),
    ),
    context.language,
  );
  const skill = skillOf(step, item, context.skills);
  return skill === undefined ? brief : `${invokeSkill(skill)}\n\n${brief}`;
}

function promptOf(
  step: BriefStep,
  item: ItemContent,
  context: ProjectContext,
  cli: string,
  report: (cli: string) => string,
): string {
  const values = placeholderValues(item, context);
  const filled = step.brief.replace(
    placeholder,
    (_, name: Placeholder) => values[name],
  );
  const protocol = protocolText(step, {
    item,
    cli,
    workInRepository: typeof context.work === "string",
  });
  return `${filled}\n\n${protocol}\n${report(cli)}`;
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
