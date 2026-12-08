// The answers to the requests of the Runs page, the dialog "Compose run" and the editor's state.
import {
  editorStateRequests,
  parseProjectRequest,
  parseRunMergeRequest,
  parseRunNowRequest,
  parseRunsCheckRequest,
  parseRunsReadRequest,
  parseRunsStartRequest,
  parseSaveEditorState,
  runsRequests,
} from "../plugin-worker.contract/index.ts";
import { type ComposeStore, check, offer, read } from "./compose.ts";
import {
  BrokenEditorStateError,
  readEditorState,
  writeEditorState,
} from "./editor-state.ts";
import { isHostRefusal, type OrcaWorker } from "./orca.ts";
import { type RunsOf, startIndexedRun } from "./run.ts";
import { listRuns, mergeRun } from "./run-list.ts";
import { type RunStatusSources, readRunNow } from "./run-now.ts";
import { handleInProject } from "./workspace.ts";

/** What these answers need of the project; main.ts binds it. */
type RunStore = ComposeStore & RunStatusSources & { runsOf: RunsOf };

/** Registers the answers to the requests of runs and of the editor's state. */
export function handleRunRequests(orca: OrcaWorker, store: RunStore): void {
  const handle = handleInProject(orca);

  handle(runsRequests.runsList, parseProjectRequest, (dir) =>
    listRuns(orca, dir, store),
  );
  handle(runsRequests.runsNow, parseRunNowRequest, (dir, { runId }) =>
    readRunNow(orca.uiState, dir, runId, store),
  );
  handle(runsRequests.runsMerge, parseRunMergeRequest, (dir, { runId }) =>
    mergeRun(orca, dir, runId, store),
  );
  handle(
    runsRequests.runsStart,
    parseRunsStartRequest,
    (dir, { project: _, ...request }) =>
      startIndexedRun(orca, dir, request, store),
  );
  handle(runsRequests.runsOffer, parseProjectRequest, (dir) =>
    offer(dir, store),
  );
  handle(runsRequests.runsCheck, parseRunsCheckRequest, (dir, request) =>
    check(dir, request, store),
  );
  handle(runsRequests.runsRead, parseRunsReadRequest, (dir, { id }) =>
    read(dir, id, store),
  );
  handle(editorStateRequests.editorState, parseProjectRequest, (dir) =>
    editorState(orca, dir),
  );
  handle(
    editorStateRequests.editorSaveState,
    parseSaveEditorState,
    (dir, { state }) => saveEditorState(orca, dir, state),
  );
}

async function editorState(orca: OrcaWorker, projectDir: string) {
  try {
    return {
      kind: "state",
      state: await readEditorState(orca.uiState, projectDir),
    };
  } catch (error) {
    if (error instanceof BrokenEditorStateError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function saveEditorState(
  orca: OrcaWorker,
  projectDir: string,
  state: Parameters<typeof writeEditorState>[2],
) {
  try {
    await writeEditorState(orca.uiState, projectDir, state);
    return { kind: "saved" };
  } catch (error) {
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}
