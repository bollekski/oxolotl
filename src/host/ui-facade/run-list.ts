// The Runs page's index entries and titles, and the merge of a finished run.
import { PipelineError } from "../../logic/pipeline.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import { type Work, WorkError } from "../../logic/work.contract/index.ts";
import {
  type IndexedRun,
  LISTED_RUNS,
  type RunMerge,
  type RunsList,
} from "../ui-facade.contract/index.ts";
import type { UiContext } from "./context.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  markMerged,
  type RecordedRunsOf,
  type RunsOf,
  runIndexName,
  syncRunIndex,
} from "./run.ts";

/** The work of the project in this folder; index.ts binds it from ProjectServices. */
export type WorkOf = (projectDir: string) => Promise<Work>;

type ListStore = {
  recordedRunsOf: RecordedRunsOf;
  workOf: WorkOf;
  unreadable: IsUnreadableStore;
};

export async function listRuns(
  ui: UiContext,
  projectDir: string,
  store: ListStore,
): Promise<RunsList> {
  let index: IndexedRun[] | null;
  try {
    index = await syncRunIndex(ui.uiState, projectDir, store.recordedRunsOf);
  } catch (error) {
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
  if (index === null)
    return {
      kind: "error",
      cause: brokenRunIndexCause(projectDir),
    };
  const runs = index.slice(-LISTED_RUNS).reverse();
  return { kind: "runs", runs, ...(await titlesOf(projectDir, store)) };
}

/** The titles by id; a run stays listed under its ids while the project's files cannot be read. */
async function titlesOf(
  projectDir: string,
  { workOf, unreadable }: ListStore,
): Promise<{ titles: Record<string, string>; titlesError: string | null }> {
  try {
    const work = await workOf(projectDir);
    const records = await Promise.all([
      work.status(),
      work.todos(),
      work.debts(),
    ]);
    return {
      titles: Object.fromEntries(
        records.flat().map(({ id, title }) => [id, title]),
      ),
      titlesError: null,
    };
  } catch (error) {
    if (unreadable(error)) return { titles: {}, titlesError: error.message };
    throw error;
  }
}

/** Merges the run through `Runs.merge`; a refusal comes back word for word. */
export async function mergeRun(
  ui: UiContext,
  projectDir: string,
  runId: string,
  store: { runsOf: RunsOf; unreadable: IsUnreadableStore },
): Promise<RunMerge> {
  try {
    const runs = await store.runsOf(projectDir);
    const merged = await runs.merge(runId);
    const { branch, base } = merged;
    if (merged.outcome === "conflict")
      return { kind: "conflict", branch, base, files: merged.files };
    await keepMerged(ui, projectDir, runId);
    if (merged.coach.outcome === "refused")
      ui.log(
        `run ${runId} is merged, but no coach session started: ${merged.coach.reason}`,
      );
    return { kind: "merged", branch, base };
  } catch (error) {
    if (
      error instanceof PipelineError ||
      error instanceof RunnerError ||
      error instanceof WorkError ||
      store.unreadable(error)
    )
      return { kind: "refused", cause: error.message };
    throw error;
  }
}

/** The branch is merged either way, so a failing UI state only goes to the plugin's log. */
async function keepMerged(
  ui: UiContext,
  projectDir: string,
  runId: string,
): Promise<void> {
  try {
    await markMerged(ui.uiState, projectDir, runId);
  } catch (error) {
    ui.log(
      `run ${runId} is merged, but the UI state did not note it under "${runIndexName(projectDir)}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
