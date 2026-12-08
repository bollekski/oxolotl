// Starts runs for the editor through the same Runs contract as `run start` of the CLI, and keeps
// the runs it started in the UI state: an index that may be lost (docs/domain-model.md, "Runs").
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
  RunsStarted,
} from "../plugin-worker.contract/index.ts";
import type { JsonValue, UiState } from "../ui-state.contract/index.ts";
import type { OrcaWorker } from "./orca.ts";
import { entryName, updateEntry } from "./storage.ts";

/** The runs of the project in this folder, the contract `run start` of the CLI uses; main.ts binds it. */
export type RunsOf = (projectDir: string) => Promise<Runs>;

/** The entry of the UI state that holds the index of runs the worker started in a project. */
const runIndexEntry = "runs";

/** How a message names the run index of the project in `projectDir`. */
export function runIndexName(projectDir: string): string {
  return entryName(projectDir, runIndexEntry);
}

/** Whether an error says that the project's files cannot be read; main.ts binds it to the stores. */
export type IsUnreadableStore = (error: unknown) => error is Error;

type StartStore = { runsOf: RunsOf; unreadable: IsUnreadableStore };

/** Starts the runs and adds each to the index; says why when the project, its files or the runner refuse it. */
export async function startIndexedRun(
  orca: OrcaWorker,
  projectDir: string,
  request: RunRequest,
  store: StartStore,
): Promise<RunsStarted> {
  let started: StartedRun[];
  try {
    started = await (await store.runsOf(projectDir)).start(request);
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
    await indexRun(orca, projectDir, {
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
  orca: OrcaWorker,
  projectDir: string,
  run: IndexedRun,
): Promise<void> {
  const key = runIndexName(projectDir);
  try {
    await updateEntry(orca.uiState, projectDir, runIndexEntry, (stored) => {
      const runs = stored === null ? [] : indexedRuns(stored);
      if (runs === null)
        orca.log(
          `the run index under "${key}" is no list of runs, so it starts anew: ${JSON.stringify(stored)}`,
        );
      return [...(runs ?? []), run];
    });
  } catch (error) {
    orca.log(
      `run ${run.runId} of ${run.items.join(", ")} started, but Orca's storage did not keep it under "${key}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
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
  return `The index of the runs this editor started, under "${runIndexName(projectDir)}" in the plugin's storage, is no list of runs; the next run started here starts it anew.`;
}

/** The runs the worker started in the project, oldest first; null when the index is no list of runs. */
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
