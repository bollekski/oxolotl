// Starts runs for the editor through the same Runs contract as `run start` of the CLI, and keeps
// the project's runs in the UI state: an index that may be lost (docs/domain-model.md, "Runs").
import {
  PipelineError,
  type RunRequest,
  type Runs,
  type StartedRun,
} from "../../logic/pipeline.contract/index.ts";
import {
  RunnerError,
  type RunTask,
} from "../../logic/runner.contract/index.ts";
import { WorkError } from "../../logic/work.contract/index.ts";
import type {
  IndexedRun,
  IsUnreadableStore,
  RunsStarted,
  SkillConfirmation,
  SkillService,
} from "../ui-facade.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import type { UiContext } from "./context.ts";
import { entryName, updateEntry } from "./storage.ts";

/** The runs of the project in this folder, the contract `run start` of the CLI uses; index.ts binds it from ProjectServices. */
export type RunsOf = (projectDir: string) => Promise<Runs>;

/** The runs started in the project from anywhere, as their records tell; index.ts binds it from ProjectServices. */
export type RecordedRunsOf = (projectDir: string) => Promise<IndexedRun[]>;

/** The entry of the UI state that holds the index of a project's runs. */
const runIndexEntry = "runs";

/** How a message names the run index of the project in `projectDir`. */
export function runIndexName(projectDir: string): string {
  return entryName(projectDir, runIndexEntry);
}

export type { IsUnreadableStore } from "../ui-facade.contract/index.ts";

type StartStore = {
  runsOf: RunsOf;
  unreadable: IsUnreadableStore;
  skills: Pick<SkillService, "prepare">;
};

/** Starts the runs and adds each to the index; says why when the project, its files or the runner refuse it. */
export async function startIndexedRun(
  ui: UiContext,
  projectDir: string,
  request: RunRequest,
  store: StartStore,
  confirmation?: SkillConfirmation,
): Promise<RunsStarted> {
  let started: StartedRun[];
  try {
    const prepared = await store.skills.prepare(
      projectDir,
      { kind: "run", request },
      confirmation,
    );
    if (prepared.kind !== "ready") return prepared;
    started = await (await store.runsOf(projectDir)).start(
      request,
      prepared.prepareWorktree,
    );
  } catch (error) {
    if (error instanceof RunnerError)
      return { kind: "runner-failed", code: error.code, cause: error.message };
    if (
      error instanceof PipelineError ||
      error instanceof WorkError ||
      store.unreadable(error)
    )
      return { kind: "refused", cause: error.message };
    throw error;
  }
  for (const run of started)
    await indexRun(ui, projectDir, {
      runId: run.runId,
      items: run.stories,
      pipeline: run.pipeline,
      worktree: request.worktree,
      coordinator: run.coordinator.handle,
      started: new Date().toISOString(),
      merged: false,
    });
  const [first] = started;
  if (first === undefined)
    throw new Error(
      `runs.start of ${projectDir} started no run and named no reason. The Runs contract starts at least one run or throws.`,
    );
  return { kind: "started", runId: first.runId };
}

/**
 * Appends the run to the project's index. The run has started either way, so a failing UI state
 * only goes to the plugin's log; an index that is no list of runs starts anew, logged as well.
 */
async function indexRun(
  ui: UiContext,
  projectDir: string,
  run: IndexedRun,
): Promise<void> {
  const key = runIndexName(projectDir);
  try {
    await updateEntry(ui.uiState, projectDir, runIndexEntry, (stored) => {
      const runs = stored === null ? [] : indexedRuns(stored);
      if (runs === null)
        ui.log(
          `the run index under "${key}" is no list of runs, so it starts anew: ${JSON.stringify(stored)}`,
        );
      return withMissing(runs ?? [], [run]);
    });
  } catch (error) {
    ui.log(
      `run ${run.runId} of ${run.items.join(", ")} started, but ${ui.uiState.place} did not keep it under "${key}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

/**
 * The project's runs, oldest first, after adding the recorded ones the index lacks, such as those
 * started from a terminal; null when the index is no list of runs.
 */
export async function syncRunIndex(
  uiState: UiState,
  projectDir: string,
  recordedRunsOf: RecordedRunsOf,
): Promise<IndexedRun[] | null> {
  const recorded = await recordedRunsOf(projectDir);
  const index = await readRunIndex(uiState, projectDir);
  if (index === null || withMissing(index, recorded) === index) return index;
  await updateEntry(uiState, projectDir, runIndexEntry, (stored) => {
    const runs = stored === null ? [] : indexedRuns(stored);
    return runs === null ? undefined : withMissing(runs, recorded);
  });
  return readRunIndex(uiState, projectDir);
}

/** `index` itself when it holds every run of `runs`; a view and a record may both name a new run. */
function withMissing(index: IndexedRun[], runs: IndexedRun[]): IndexedRun[] {
  const known = new Set(index.map(({ runId }) => runId));
  const missing = runs.filter(({ runId }) => !known.has(runId));
  return missing.length === 0
    ? index
    : [...index, ...missing].sort((a, b) => a.started.localeCompare(b.started));
}

/** Notes in the index that the run's branch is merged. */
export async function markMerged(
  uiState: UiState,
  projectDir: string,
  runId: string,
): Promise<void> {
  await updateEntry(uiState, projectDir, runIndexEntry, (stored) => {
    const runs = stored === null ? null : indexedRuns(stored);
    // An index lost or broken since the list was read keeps what it holds.
    if (runs === null) return stored ?? [];
    return runs.map((run) =>
      run.runId === runId ? { ...run, merged: true } : run,
    );
  });
}

/** Keeps the final tasks of the run once, even when status reads overlap. */
export async function keepFinalTasks(
  uiState: UiState,
  projectDir: string,
  runId: string,
  finalTasks: RunTask[],
): Promise<void> {
  await updateEntry(uiState, projectDir, runIndexEntry, (stored) => {
    const runs = indexedRuns(stored);
    const run = runs?.findLast((entry) => entry.runId === runId);
    if (runs === null || run === undefined || run.finalTasks !== undefined)
      return;
    return runs.map((entry) =>
      entry === run ? { ...run, finalTasks } : entry,
    );
  });
}

/** Why the project's run index cannot be listed, for an index that is no list of runs. */
export function brokenRunIndexCause(projectDir: string): string {
  return `The index of the project's runs, under "${runIndexName(projectDir)}" in the plugin's storage, is no list of runs; the next run started here starts it anew.`;
}

/** The runs the index holds, oldest first; null when the index is no list of runs. */
export async function readRunIndex(
  uiState: UiState,
  projectDir: string,
): Promise<IndexedRun[] | null> {
  const stored = await uiState.get(projectDir, runIndexEntry);
  return stored === null ? [] : indexedRuns(stored);
}

function indexedRuns(stored: JsonValue): IndexedRun[] | null {
  if (!Array.isArray(stored)) return null;
  const runs = stored.map(indexedRun);
  return runs.every((run) => run !== null) ? runs : null;
}

function indexedRun(entry: JsonValue): IndexedRun | null {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry))
    return null;
  const {
    runId,
    items,
    pipeline,
    worktree,
    coordinator,
    started,
    merged,
    finalTasks,
  } = entry;
  if (
    typeof runId !== "string" ||
    !Array.isArray(items) ||
    items.length === 0 ||
    !items.every((item) => typeof item === "string") ||
    typeof pipeline !== "string" ||
    typeof worktree !== "boolean" ||
    typeof coordinator !== "string" ||
    typeof started !== "string" ||
    typeof merged !== "boolean" ||
    (finalTasks !== undefined &&
      (!Array.isArray(finalTasks) || !finalTasks.every(isFinalTask)))
  )
    return null;
  return {
    runId,
    items,
    pipeline,
    worktree,
    coordinator,
    started,
    merged,
    ...(finalTasks === undefined ? {} : { finalTasks }),
  };
}

function isFinalTask(entry: JsonValue): entry is RunTask {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry))
    return false;
  const { taskId, title, state, worker } = entry;
  const settled = state === "completed" || state === "failed";
  return (
    typeof taskId === "string" &&
    typeof title === "string" &&
    // Older entries accepted a worker handle on completed and failed tasks.
    (settled
      ? worker === null || typeof worker === "string"
      : state === "open" && worker === null)
  );
}
