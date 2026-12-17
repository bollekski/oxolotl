// The requests of the Requirements page: what it shows beyond `work.list`, and what it changes.
import type {
  DebtStatus,
  Finding,
  TodoStatus,
} from "../../logic/work.contract/index.ts";
import type { ProjectRequest, WorkspaceProblem } from "./project.ts";

export const requirementRequests = {
  details: "requirements.details",
  open: "requirements.open",
  todoAdd: "requirements.todoAdd",
  todoDone: "requirements.todoDone",
  move: "requirements.move",
  pipeline: "requirements.pipeline",
  remove: "requirements.remove",
  capture: "requirements.capture",
  sourceControl: "requirements.sourceControl",
} as const;

/**
 * How often the page asks `requirements.details` again while it is in sight: a commit changes no
 * file of the work store, so no `work.changed` tells of it.
 */
export const DETAILS_EVERY_MS = 5_000;

/** The findings of `check`, or why it could not run. */
export type CheckAnswer =
  | { kind: "findings"; findings: Finding[] }
  | { kind: "error"; cause: string };

/** How many files of the work store are uncommitted, or why nobody can tell. */
export type UncommittedAnswer =
  | { kind: "files"; count: number }
  | { kind: "error"; cause: string };

/** `requirements.details`: what the page shows beyond the work list. */
export type RequirementsDetails =
  | {
      kind: "details";
      /** The folder of the work store, relative to the project. */
      workDir: string | null;
      /** Every done todo, ordered by id. */
      doneTodos: TodoStatus[];
      /** The ids of the todos, done ones too, that await their review or have an unmet verdict. */
      todoReviews: { id: string; awaitsReview: boolean }[];
      /** Every paid debt that is not delivered: it awaits its review or has an unmet verdict. */
      reviewDebts: DebtStatus[];
      check: CheckAnswer;
      uncommitted: UncommittedAnswer;
    }
  | { kind: "error"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** A change of the page: done, or refused in the words of whoever refused it. */
export type ActionAnswer =
  | { kind: "done" }
  | { kind: "refused"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `requirements.todoAdd`: the todo as typed. */
export type TodoAddRequest = ProjectRequest & {
  /** The title, one line. */
  work: string;
  /** One measure each. */
  measures: string[];
  due: string | null;
  when: string | null;
};

/** `requirements.open`, `requirements.todoDone` and `requirements.remove`. */
type EntryRequest = ProjectRequest & { id: string };

/** `requirements.move`: the entry and its new id. */
type MoveRequest = EntryRequest & { to: string };

export const captureKinds = ["idea", "bug", "debt"] as const;
export type CaptureKind = (typeof captureKinds)[number];

/** `requirements.capture`: what to capture, in one line. */
export type CaptureRequest = ProjectRequest & {
  capture: CaptureKind;
  text: string;
};

/** What of the plugin's settings keeps an agent session from starting; the editor words it. */
export type SettingFault =
  | { fault: "prompt-empty"; setting: string }
  | { fault: "prompt-without-text"; setting: string }
  | { fault: "not-text"; setting: string }
  | {
      fault: "unknown-agent";
      setting: string;
      value: string;
      known: string[];
    }
  | { fault: "effort-without-model"; effort: string; model: string };

/** `requirements.capture`: the session that started, or why none did. */
export type CaptureAnswer =
  | { kind: "launched"; terminal: string }
  | { kind: "setting"; fault: SettingFault }
  | { kind: "refused"; cause: string }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

type Fields = ProjectRequest & Record<string, unknown>;

/** The fields of a request; the project itself is parsed by `parseProjectRequest`. */
function fieldsOf(project: ProjectRequest, input: unknown): Fields {
  return { ...(input as Record<string, unknown>), ...project };
}

function refused(name: string, shape: string, input: unknown): Error {
  return new Error(
    `${name} needs ${shape}, got ${JSON.stringify(input)}. Send what the page's form holds.`,
  );
}

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const isOptionalText = (value: unknown): value is string | null =>
  value === null || isText(value);

/** Parses the input of `requirements.todoDone` and `requirements.remove`. */
export function parseEntryRequest(
  project: ProjectRequest,
  input: unknown,
): EntryRequest {
  const { id } = fieldsOf(project, input);
  if (!isText(id))
    throw refused("An entry request", '{"project", "id"}', input);
  return { ...project, id };
}

export function parseItemPipeline(project: ProjectRequest, input: unknown) {
  const { ids, pipeline } = fieldsOf(project, input);
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    !ids.every(isText) ||
    !isOptionalText(pipeline)
  )
    throw refused(
      requirementRequests.pipeline,
      '{"project", "ids": [...], "pipeline": name or null}',
      input,
    );
  return { ids: [...new Set(ids)], pipeline };
}

export function parseMoveRequest(
  project: ProjectRequest,
  input: unknown,
): MoveRequest {
  const { id, to } = fieldsOf(project, input);
  if (!isText(id) || !isText(to))
    throw refused("requirements.move", '{"project", "id", "to"}', input);
  return { ...project, id, to };
}

export function parseTodoAddRequest(
  project: ProjectRequest,
  input: unknown,
): TodoAddRequest {
  const { work, measures, due, when } = fieldsOf(project, input);
  if (
    !isText(work) ||
    !Array.isArray(measures) ||
    !measures.every(isText) ||
    !isOptionalText(due) ||
    !isOptionalText(when)
  )
    throw refused(
      "requirements.todoAdd",
      '{"project", "work", "measures": [], "due", "when"}',
      input,
    );
  return { ...project, work, measures, due, when };
}

export function parseCaptureRequest(
  project: ProjectRequest,
  input: unknown,
): CaptureRequest {
  const { capture, text } = fieldsOf(project, input);
  const kind = captureKinds.find((known) => known === capture);
  if (kind === undefined || !isText(text) || /[\r\n]/.test(text))
    throw refused(
      "requirements.capture",
      `{"project", "capture": ${captureKinds.join(" | ")}, "text": one line}`,
      input,
    );
  return { ...project, capture: kind, text: text.trim() };
}
