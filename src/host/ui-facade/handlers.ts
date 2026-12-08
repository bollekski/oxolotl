import { contextFile } from "../../cross-cutting/product.model/index.ts";
import {
  type ContextOpen,
  type ItemOpenRequest,
  isHostRefusal,
  type MapSettingsAnswer,
  type MapSettingsSaved,
  type ProjectFocused,
  type ProjectRequest,
  parseItemOpenRequest,
  parseProjectRequest,
  parseSaveMapSettings,
  requests,
  type SaveMapSettings,
  type WatchWork,
  type WorkList,
  type WorkWatch,
} from "../ui-facade.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import { type UiContext, withoutNavigation } from "./context.ts";
import {
  BrokenMapSettingsError,
  readMapSettings,
  writeMapSettings,
} from "./map-settings.ts";
import { inProject, projectDirOf, workspaceOf } from "./workspace.ts";

/** Reads the work list of the project in this folder. */
type ReadWorkList = (projectDir: string) => Promise<WorkList>;

/** What the worker does with the project's work store; index.ts binds it from ProjectServices. */
export type WorkStore = {
  read: ReadWorkList;
  watch: WatchWork;
  /** Where the user changes the work item or debt with this id: the file the host's editor opens. */
  locationOf(projectDir: string, id: string): Promise<string>;
  /** Whether `locationOf` failed because the project's work cannot be read or knows no such id. */
  unreadable(error: unknown): error is Error;
};

/** Registers the answers to every request the editor sends. */
export function handleRequests(ui: UiContext, store: WorkStore): void {
  ui.handle(
    requests.workList,
    async (input): Promise<WorkList> =>
      inProject(ui, parseProjectRequest(input), store.read),
  );
  ui.handle(
    requests.workWatch,
    async (input): Promise<WorkWatch> =>
      inProject(ui, parseProjectRequest(input), async (project) => ({
        ...(await store.watch(project)),
        project,
      })),
  );
  ui.handle(requests.projectFocused, async () => focusedProject(ui));
  ui.handle(requests.contextOpen, async (input) =>
    openFile(ui, parseProjectRequest(input), contextFile),
  );
  ui.handle(requests.itemOpen, async (input) =>
    openItem(ui, parseItemOpenRequest(input), store),
  );
  ui.handle(requests.mapSettings, async (input) =>
    mapSettings(ui, parseProjectRequest(input)),
  );
  ui.handle(requests.mapSaveSettings, async (input) =>
    saveMapSettings(ui, parseSaveMapSettings(input), store.watch),
  );
}

async function mapSettings(
  ui: UiContext,
  request: ProjectRequest,
): Promise<MapSettingsAnswer> {
  try {
    const projectDir = await projectDirOf(ui, request);
    return {
      kind: "settings",
      settings: await readMapSettings(ui.uiState, projectDir),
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
  ui: UiContext,
  request: SaveMapSettings,
  watch: WatchWork,
): Promise<MapSettingsSaved> {
  try {
    const projectDir = await projectDirOf(ui, request);
    await writeMapSettings(ui.uiState, projectDir, request.settings);
    await watch(projectDir);
    return { kind: "saved" };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

async function focusedProject(ui: UiContext): Promise<ProjectFocused> {
  try {
    const { id, path } = await ui.workspaces.focused();
    return { kind: "focused", project: path, workspace: id };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    throw error;
  }
}

/** Opens the place of the work item or debt in the host's editor; an unknown id is the host's refusal. */
async function openItem(
  ui: UiContext,
  request: ItemOpenRequest,
  store: WorkStore,
): Promise<ContextOpen> {
  let location: string;
  try {
    location = await store.locationOf(
      await projectDirOf(ui, request),
      request.id,
    );
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (store.unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
  return openFile(ui, request, location);
}

/** Opens `file`, relative to the project folder, in the host's editor of the project's workspace. */
export async function openFile(
  ui: UiContext,
  { project }: ProjectRequest,
  file: string,
): Promise<ContextOpen> {
  try {
    if (ui.navigation === null)
      return {
        kind: "error",
        cause: withoutNavigation(`Open ${file} in your editor.`),
      };
    const workspace = await workspaceOf(ui.workspaces, { project });
    await ui.navigation.openFile(workspace.id, file);
    return { kind: "opened" };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}
