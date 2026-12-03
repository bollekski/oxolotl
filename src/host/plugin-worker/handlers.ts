import { contextFile } from "../../cross-cutting/product.model/index.ts";
import {
  type ContextOpen,
  type ItemOpenRequest,
  type MapSettingsAnswer,
  type MapSettingsSaved,
  type ProjectFocused,
  type ProjectRequest,
  parseItemOpenRequest,
  parsePeekRequest,
  parseProjectRequest,
  parseSaveMapSettings,
  parseTerminalRequest,
  requests,
  type SaveMapSettings,
  type WorkList,
  type WorkWatch,
} from "../plugin-worker.contract/index.ts";
import { focusTerminal, peekTerminal } from "./live.ts";
import {
  BrokenMapSettingsError,
  readMapSettings,
  writeMapSettings,
} from "./map-settings.ts";
import { isHostRefusal, type OrcaWorker } from "./orca.ts";
import type { WatchWork } from "./watch.ts";
import {
  focusedWorkspace,
  inProject,
  projectDirOf,
  WorkspaceNotFoundError,
  workspaceOf,
} from "./workspace.ts";

/** Reads the work list of the project in this folder. */
type ReadWorkList = (projectDir: string) => Promise<WorkList>;

/** What the worker does with the project's work store; main.ts binds it. */
export type WorkStore = {
  read: ReadWorkList;
  watch: WatchWork;
  /** Where the user changes the work item or debt with this id: the file Orca's editor opens. */
  locationOf(projectDir: string, id: string): Promise<string>;
  /** Whether `locationOf` failed because the project's work cannot be read or knows no such id. */
  unreadable(error: unknown): error is Error;
};

/** Registers the answers to every request the editor sends. */
export function handleRequests(orca: OrcaWorker, store: WorkStore): void {
  orca.panels.handle(
    requests.workList,
    async (input): Promise<WorkList> =>
      inProject(orca, parseProjectRequest(input), store.read),
  );
  orca.panels.handle(
    requests.workWatch,
    async (input): Promise<WorkWatch> =>
      inProject(orca, parseProjectRequest(input), async (project) => ({
        ...(await store.watch(project)),
        project,
      })),
  );
  orca.panels.handle(requests.projectFocused, async () => focusedProject(orca));
  orca.panels.handle(requests.contextOpen, async (input) =>
    openFile(orca, parseProjectRequest(input), contextFile),
  );
  orca.panels.handle(requests.itemOpen, async (input) =>
    openItem(orca, parseItemOpenRequest(input), store),
  );
  orca.panels.handle(requests.mapSettings, async (input) =>
    mapSettings(orca, parseProjectRequest(input)),
  );
  orca.panels.handle(requests.mapSaveSettings, async (input) =>
    saveMapSettings(orca, parseSaveMapSettings(input), store.watch),
  );
  orca.panels.handle(requests.terminalFocus, async (input) =>
    focusTerminal(orca, parseTerminalRequest(input)),
  );
  orca.panels.handle(requests.terminalPeek, async (input) =>
    peekTerminal(orca, parsePeekRequest(input)),
  );
}

async function mapSettings(
  orca: OrcaWorker,
  request: ProjectRequest,
): Promise<MapSettingsAnswer> {
  try {
    const projectDir = await projectDirOf(orca, request);
    return {
      kind: "settings",
      settings: await readMapSettings(orca.storage, projectDir),
    };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (error instanceof BrokenMapSettingsError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

async function saveMapSettings(
  orca: OrcaWorker,
  request: SaveMapSettings,
  watch: WatchWork,
): Promise<MapSettingsSaved> {
  try {
    const projectDir = await projectDirOf(orca, request);
    await writeMapSettings(orca.storage, projectDir, request.settings);
    await watch(projectDir);
    return { kind: "saved" };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

async function focusedProject(orca: OrcaWorker): Promise<ProjectFocused> {
  try {
    const { id, path } = await focusedWorkspace(orca.host);
    return { kind: "focused", project: path, workspace: id };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    throw error;
  }
}

/** Opens the place of the work item or debt in Orca's editor; an unknown id is Orca's refusal. */
async function openItem(
  orca: OrcaWorker,
  request: ItemOpenRequest,
  store: WorkStore,
): Promise<ContextOpen> {
  let location: string;
  try {
    location = await store.locationOf(
      await projectDirOf(orca, request),
      request.id,
    );
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
  return openFile(orca, request, location);
}

/** Opens `file`, relative to the project folder, in Orca's editor of the project's workspace. */
export async function openFile(
  orca: OrcaWorker,
  { project }: ProjectRequest,
  file: string,
): Promise<ContextOpen> {
  try {
    const workspace = await workspaceOf(orca.host, { project });
    await orca.host.call("editor.open", {
      workspaceId: workspace.id,
      path: file,
    });
    return { kind: "opened" };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}
