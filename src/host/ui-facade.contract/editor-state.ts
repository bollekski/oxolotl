// What the editor remembers per project besides the map settings (editor.state,
// editor.saveState): how the user left it.
import type { MapSettingsSaved } from "./index.ts";
import {
  type ProjectRequest,
  parseProjectRequest,
  type WorkspaceProblem,
} from "./project.ts";
import { type StartChoice, startChoiceOf } from "./start.ts";

export const editorStateRequests = {
  editorState: "editor.state",
  editorSaveState: "editor.saveState",
} as const;

export const editorPages = [
  "map",
  "list",
  "board",
  "runs",
  "pipelines",
  "settings",
  "companion",
] as const;
/** A page of the editor's navigation. */
export type EditorPage = (typeof editorPages)[number];

const requirementsTabs = ["tree", "todos", "debts"] as const;
export type RequirementsTab = (typeof requirementsTabs)[number];

/**
 * What the requirements list keeps: its tab, its search and the ids of its open nodes; `open` is
 * null until a list folded the tree, which then opens as on the first start.
 */
export type ListMemory = {
  tab: RequirementsTab;
  query: string;
  open: string[] | null;
};

/**
 * The selection, pipeline, steps per item and cap of the last run composed, as `runs.start` took
 * them.
 */
export type LastStart = {
  items: string[];
  pipeline: string;
  only: Record<string, string[]>;
  max: number | null;
};

/** Model and effort of a step as typed; empty leaves it to the agent. */
export type TypedSetup = { model: string; effort: string };

/**
 * A run as the page "Compose run" holds it: the chosen ids in order, the ids each step leaves
 * out, the cap as typed, the model and effort typed per step, the pipeline and the start
 * conditions.
 */
export type ComposedRun = {
  ids: string[];
  off: Record<string, string[]>;
  max: string;
  setups: Record<string, TypedSetup>;
  pipeline: string;
  worktree: boolean;
  /** Whether independent items get a run each; it counts only with `worktree`. */
  parallel: boolean;
};

/**
 * An unfinished run of the page "Compose run": the host drops the editor's frame when its tab
 * leaves the front, and the new frame composes on from this.
 */
export type ComposeDraft = {
  run: ComposedRun;
  /** The worktree setting the run last followed; null in an entry stored before there was one. */
  worktreeSetting: boolean | null;
  /** The text of the search over the offer. */
  query: string;
  /** Whether the Runs page shows it; false once the user went back to the list of runs. */
  shown: boolean;
};

/**
 * How the user left the editor. The map's level is part of the map settings. `run` is the id of
 * the run that was open on the Runs page, null when none was.
 */
export type EditorState = {
  page: EditorPage;
  list: ListMemory;
  run: string | null;
  lastStart: LastStart | null;
  /** The last choice of the dialog "Start". */
  startChoice: StartChoice | null;
  /** The unfinished run of "Compose run"; null without one. */
  composing: ComposeDraft | null;
};

/** How the editor opens on the first start. */
export const FIRST_EDITOR_STATE: EditorState = {
  page: "map",
  list: { tab: "tree", query: "", open: null },
  run: null,
  lastStart: null,
  startChoice: null,
  composing: null,
};

/** `editor.state`: the state stored for the project, null on the first start. */
export type EditorStateAnswer =
  | { kind: "state"; state: EditorState | null }
  | {
      kind: "error";
      /** Why the stored state is unusable, naming the storage key. */
      cause: string;
    }
  | { kind: "no-workspace"; problem: WorkspaceProblem };

/** `editor.saveState`: the state to keep for the project. */
type SaveEditorState = ProjectRequest & { state: EditorState };

/** `editor.saveState`: saved, or why not; the same as `map.saveSettings`. */
export type EditorStateSaved = MapSettingsSaved;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

function broken(field: string, wanted: string, value: unknown): Error {
  return new Error(
    `editor state: ${field} must be ${wanted}, got ${JSON.stringify(value)}`,
  );
}

/** The state in `value`; throws naming the first field that is wrong. */
export function parseEditorState(value: unknown): EditorState {
  if (!isRecord(value))
    throw broken(
      "the state",
      "an object with page, list, run and lastStart",
      value,
    );
  const page = editorPages.find((candidate) => candidate === value.page);
  if (page === undefined)
    throw broken("page", `one of ${editorPages.join(", ")}`, value.page);
  const { run } = value;
  if (run !== null && typeof run !== "string")
    throw broken("run", "null or the id of a run", run);
  return {
    page,
    list: parseListMemory(value.list),
    run,
    lastStart: parseLastStart(value.lastStart),
    startChoice: parseStartChoice(value.startChoice),
    composing: parseComposing(value.composing),
  };
}

const isStringLists = (value: unknown): value is Record<string, string[]> =>
  isRecord(value) && Object.values(value).every(isStrings);

const isSetups = (value: unknown): value is Record<string, TypedSetup> =>
  isRecord(value) &&
  Object.values(value).every(
    (setup) =>
      isRecord(setup) &&
      typeof setup.model === "string" &&
      typeof setup.effort === "string",
  );

/**
 * An entry stored before the editor kept an unfinished run holds none; one stored while "Compose
 * run" was a dialog names no `shown`, since it was kept only while the dialog was open.
 */
function parseComposing(value: unknown): ComposeDraft | null {
  if (value === undefined || value === null) return null;
  const run = isRecord(value) ? value.run : undefined;
  if (
    !isRecord(value) ||
    typeof value.query !== "string" ||
    (value.shown !== undefined && typeof value.shown !== "boolean") ||
    (value.worktreeSetting !== undefined &&
      value.worktreeSetting !== null &&
      typeof value.worktreeSetting !== "boolean") ||
    !isRecord(run) ||
    !isStrings(run.ids) ||
    !isStringLists(run.off) ||
    typeof run.max !== "string" ||
    !isSetups(run.setups) ||
    typeof run.pipeline !== "string" ||
    typeof run.worktree !== "boolean" ||
    typeof run.parallel !== "boolean"
  )
    throw broken(
      "composing",
      "null or an object with query, shown, worktreeSetting and a run of ids, off, max, setups, pipeline, worktree and parallel",
      value,
    );
  return {
    query: value.query,
    shown: value.shown !== false,
    worktreeSetting: value.worktreeSetting ?? null,
    run: {
      ids: run.ids,
      off: run.off,
      max: run.max,
      setups: run.setups,
      pipeline: run.pipeline,
      worktree: run.worktree,
      parallel: run.parallel,
    },
  };
}

/** An entry stored before the dialog "Start" holds no choice. */
function parseStartChoice(value: unknown): StartChoice | null {
  if (value === undefined || value === null) return null;
  const choice = startChoiceOf(value);
  if (choice === null)
    throw broken(
      "startChoice",
      "null or an object with mode, pipeline, review, worktree, agent, model, effort and template",
      value,
    );
  return choice;
}

function parseListMemory(value: unknown): ListMemory {
  if (!isRecord(value))
    throw broken("list", "an object with tab, query and open", value);
  const tab = requirementsTabs.find((candidate) => candidate === value.tab);
  if (tab === undefined)
    throw broken(
      "list.tab",
      `one of ${requirementsTabs.join(", ")}`,
      value.tab,
    );
  const { query, open } = value;
  if (typeof query !== "string") throw broken("list.query", "a text", query);
  if (open !== null && !isStrings(open))
    throw broken("list.open", "null or a list of ids", open);
  return { tab, query, open };
}

function parseLastStart(value: unknown): LastStart | null {
  if (value === null) return null;
  if (
    !isRecord(value) ||
    !isStrings(value.items) ||
    typeof value.pipeline !== "string" ||
    !isRecord(value.only) ||
    !Object.values(value.only).every(isStrings) ||
    (value.max !== null && typeof value.max !== "number")
  )
    throw broken(
      "lastStart",
      "null or an object with items, pipeline, only and max",
      value,
    );
  return {
    items: value.items,
    pipeline: value.pipeline,
    only: value.only as Record<string, string[]>,
    max: value.max,
  };
}

/** Parses the input of `editor.saveState`; throws naming what is wrong. */
export function parseSaveEditorState(input: unknown): SaveEditorState {
  const { project } = parseProjectRequest(input);
  const state = parseEditorState((input as { state?: unknown }).state);
  return { project, state };
}
