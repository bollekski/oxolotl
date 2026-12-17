// The answers to the requests of the Runs page, of "Compose run" and the editor's state.

import { PipelineError } from "../../logic/pipeline.contract/index.ts";
import { type Runner, RunnerError } from "../../logic/runner.contract/index.ts";
import type {
  BoardRun,
  BoardRuns,
  IndexedRun,
  ProjectServices,
  RunActions,
  RunNow,
  RunPoints,
  SkillService,
} from "../ui-facade.contract/index.ts";
import {
  awaitsMerge,
  editorStateRequests,
  isHostRefusal,
  parseProjectRequest,
  parseRunActionsRequest,
  parseRunMergeRequest,
  parseRunNowRequest,
  parseRunPointsRequest,
  parseRunsCheckRequest,
  parseRunsPreviewRequest,
  parseRunsReadRequest,
  parseRunsStartRequest,
  parseSaveEditorState,
  runsRequests,
} from "../ui-facade.contract/index.ts";
import { type ComposeStore, check, offer, preview, read } from "./compose.ts";
import type { UiContext } from "./context.ts";
import {
  BrokenEditorStateError,
  readEditorState,
  writeEditorState,
} from "./editor-state.ts";
import {
  brokenRunIndexCause,
  type RecordedRunsOf,
  type RunsOf,
  startIndexedRun,
  syncRunIndex,
} from "./run.ts";
import { listRuns, mergeRun } from "./run-list.ts";
import { type RunStatusSources, readRunNow, runNow } from "./run-now.ts";
import { handleInProject } from "./workspace.ts";

/** What these answers need of the project; index.ts binds it from ProjectServices. */
type RunStore = ComposeStore &
  RunStatusSources &
  Pick<ProjectServices, "actionsOf" | "unmetInRun"> & {
    runsOf: RunsOf;
    recordedRunsOf: RecordedRunsOf;
    skills: Pick<SkillService, "prepare">;
  };

/** Registers the answers to the requests of runs and of the editor's state. */
export function handleRunRequests(ui: UiContext, store: RunStore): void {
  const handle = handleInProject(ui);

  const starts = new Map<string, number>();
  handle(runsRequests.boardRuns, parseProjectRequest, (dir) =>
    readBoardRuns(ui, dir, store, starts),
  );
  handle(runsRequests.runsList, parseProjectRequest, (dir) =>
    listRuns(ui, dir, store),
  );
  handle(
    runsRequests.runsPoints,
    parseRunPointsRequest,
    async (dir, { runId }): Promise<RunPoints> => {
      try {
        const runs = await store.runsOf(dir);
        return { kind: "points", points: await runs.pointsOf(runId) };
      } catch (error) {
        if (error instanceof PipelineError || store.unreadable(error))
          return { kind: "error", cause: error.message };
        throw error;
      }
    },
  );
  handle(
    runsRequests.runsActions,
    parseRunActionsRequest,
    async (dir, { runId }): Promise<RunActions> => {
      try {
        return { kind: "actions", actions: await store.actionsOf(dir, runId) };
      } catch (error) {
        if (store.unreadable(error))
          return { kind: "error", cause: error.message };
        throw error;
      }
    },
  );
  handle(runsRequests.runsNow, parseRunNowRequest, (dir, { runId }) =>
    readRunNow(ui.uiState, dir, runId, store),
  );
  handle(runsRequests.runsMerge, parseRunMergeRequest, (dir, { runId }) =>
    mergeRun(ui, dir, runId, store),
  );
  handle(
    runsRequests.runsStart,
    parseRunsStartRequest,
    (dir, { project: _, confirmation, ...request }) =>
      startIndexedRun(ui, dir, request, store, confirmation),
  );
  handle(runsRequests.runsOffer, parseProjectRequest, (dir) =>
    offer(dir, store),
  );
  handle(runsRequests.runsCheck, parseRunsCheckRequest, (dir, request) =>
    check(dir, request, store),
  );
  handle(
    runsRequests.runsPreview,
    parseRunsPreviewRequest,
    (dir, { project: _, ...request }) => preview(dir, request, store),
  );
  handle(runsRequests.runsRead, parseRunsReadRequest, (dir, { id }) =>
    read(dir, id, store),
  );
  handle(editorStateRequests.editorState, parseProjectRequest, (dir) =>
    editorState(ui, dir),
  );
  handle(
    editorStateRequests.editorSaveState,
    parseSaveEditorState,
    (dir, { state }) => saveEditorState(ui, dir, state),
  );
}

async function editorState(ui: UiContext, projectDir: string) {
  try {
    return {
      kind: "state",
      state: await readEditorState(ui.uiState, projectDir),
    };
  } catch (error) {
    if (error instanceof BrokenEditorStateError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function saveEditorState(
  ui: UiContext,
  projectDir: string,
  state: Parameters<typeof writeEditorState>[2],
) {
  try {
    await writeEditorState(ui.uiState, projectDir, state);
    return { kind: "saved" };
  } catch (error) {
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

/** The latest run of every item; `starts` remembers when each dispatch began. */
async function readBoardRuns(
  ui: UiContext,
  dir: string,
  store: RunStore,
  starts: Map<string, number>,
): Promise<BoardRuns> {
  let index: IndexedRun[] | null;
  try {
    index = await syncRunIndex(ui.uiState, dir, store.recordedRunsOf);
  } catch (error) {
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
  if (index === null) return { kind: "error", cause: brokenRunIndexCause(dir) };
  const runner = store.runnerOf(dir);
  const runs = await Promise.all(
    latestRuns(index).map(async (run): Promise<BoardRun> => {
      const now = await runNow(ui.uiState, dir, run, store);
      const times = await startsOf(now, runner, starts);
      try {
        const unmet = awaitsMerge(run, now)
          ? await store.unmetInRun(dir, run.runId, run.items)
          : [];
        return { ...run, now, starts: times, unmet };
      } catch (error) {
        // One broken run branch marks its own cards; the others stay readable.
        if (!store.unreadable(error)) throw error;
        return {
          ...run,
          now: { kind: "unreadable", cause: error.message },
          starts: times,
          unmet: [],
        };
      }
    }),
  );
  return { kind: "runs", runs };
}

/** Newest first. The Runs page limits history to ten; an older group may still hold a card. */
function latestRuns(index: readonly IndexedRun[]): IndexedRun[] {
  const seen = new Set<string>();
  return index.toReversed().filter((run) => {
    const needed = run.items.some((id) => !seen.has(id));
    for (const id of run.items) seen.add(id);
    return needed;
  });
}

/**
 * Start of each task a worker holds now; finished ones are left out, because each question may cost
 * a process. One the runner cannot tell is left out, too: its card says so.
 */
async function startsOf(
  now: RunNow,
  runner: Runner,
  starts: Map<string, number>,
): Promise<Record<string, number>> {
  const times: Record<string, number> = {};
  if (now.kind !== "known" || !runner.dispatchStartedAt) return times;
  for (const { taskId, dispatchId, worker } of now.tasks) {
    if (worker === null || dispatchId === undefined) continue;
    try {
      const start =
        starts.get(dispatchId) ?? (await runner.dispatchStartedAt(dispatchId));
      starts.set(dispatchId, start);
      times[taskId] = start;
    } catch (error) {
      if (!(error instanceof RunnerError)) throw error;
    }
  }
  return times;
}
