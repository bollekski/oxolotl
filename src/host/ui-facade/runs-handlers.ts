// The answers to the requests of the Runs page, of "Compose run" and the editor's state.

import { PipelineError } from "../../logic/pipeline.contract/index.ts";
import type {
  ProjectServices,
  RunActions,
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
  type RunsOf,
  readRunIndex,
  startIndexedRun,
} from "./run.ts";
import { listRuns, mergeRun } from "./run-list.ts";
import { type RunStatusSources, readRunNow, runNow } from "./run-now.ts";
import { handleInProject } from "./workspace.ts";

/** What these answers need of the project; index.ts binds it from ProjectServices. */
type RunStore = ComposeStore &
  RunStatusSources &
  Pick<ProjectServices, "actionsOf" | "unmetInRun"> & {
    runsOf: RunsOf;
    skills: Pick<SkillService, "prepare">;
  };

/** Registers the answers to the requests of runs and of the editor's state. */
export function handleRunRequests(ui: UiContext, store: RunStore): void {
  const handle = handleInProject(ui);

  const starts = new Map<string, number>();
  handle(runsRequests.boardRuns, parseProjectRequest, async (dir) => {
    const index = await readRunIndex(ui.uiState, dir);
    if (index === null)
      return { kind: "error", cause: brokenRunIndexCause(dir) };
    // The Runs page limits history to ten. An older group may still hold a card.
    const seen = new Set<string>();
    const latest = index.reverse().filter((run) => {
      const needed = run.items.some((id) => !seen.has(id));
      for (const id of run.items) seen.add(id);
      return needed;
    });
    const runner = store.runnerOf(dir);
    const runs = await Promise.all(
      latest.map(async (run) => {
        const now = await runNow(ui.uiState, dir, run, store);
        const times: Record<string, number> = {};
        if (now.kind === "known" && runner.dispatchStartedAt) {
          for (const { taskId, dispatchId } of now.tasks) {
            if (dispatchId === undefined) continue;
            const start =
              starts.get(dispatchId) ??
              (await runner.dispatchStartedAt(dispatchId));
            starts.set(dispatchId, start);
            times[taskId] = start;
          }
        }
        const unmet = awaitsMerge(run, now)
          ? await store.unmetInRun(dir, run.runId, run.items)
          : [];
        return { ...run, now, starts: times, unmet };
      }),
    );
    return { kind: "runs", runs };
  });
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
