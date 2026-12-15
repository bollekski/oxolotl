// `oxo ui`: the UI facade of one project served on one address (story portable-views/080). The UI
// state and the settings live in the user's folders. A host binding, such as the herdr app's in
// whose terminal the server runs, brings the workspaces, the agents and the navigation; without
// one the one workspace is the project's folder, no agent is observed and nothing navigates.
import { randomBytes } from "node:crypto";
import { basename } from "node:path";
import type { AgentCatalog } from "../../logic/agent-catalog.contract/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import {
  type SessionObservation,
  SessionObservationError,
} from "../../logic/session-observation.contract/index.ts";
import { createUiFacade } from "../ui-facade/index.ts";
import type {
  AgentSettingKeys,
  Navigation,
  UiFacade,
  ViewHost,
} from "../ui-facade.contract/index.ts";
import {
  createEventChannel,
  type ServedUi,
  serveUi,
} from "../ui-server/index.ts";
import { createFileUiState, type UserFolders } from "../ui-state.json/index.ts";
import { createFileUserSettings } from "../user-settings.json/index.ts";
import {
  type Workspace,
  WorkspaceNotFoundError,
  type Workspaces,
} from "../workspaces.contract/index.ts";
import { uiProjectServices } from "./ui-services.ts";

/** How often the server asks whether the single sessions' terminals are still open. */
const SESSIONS_EVERY_MS = 5_000;

/** The agents the setting `agent` of the settings file may name, with the names of their settings. */
const fileAgentSettings: AgentSettingKeys = {
  claude: { model: "claudeModel", effort: "claudeEffort" },
  codex: { model: "codexModel", effort: "codexEffort" },
  // agy has no effort of its own: its model ids carry the level.
  agy: { model: "agyModel", effort: null },
};

/** What the program the server runs in shows of workspaces, agents and navigation. */
export type UiHost = {
  workspaces: Workspaces;
  observation: SessionObservation;
  navigation: Navigation | null;
};

export type LocalUiSettings = {
  /** The project's folder: the root of its Git repository. */
  projectDir: string;
  /** The host the server runs in; `log` writes to the server's log. */
  host(log: (message: string) => void): UiHost;
  folders: UserFolders;
  agents: AgentCatalog;
  runnerOf(projectDir: string): Runner;
  /** How a brief calls the CLI. */
  cli(): string;
  /** Where the server writes its log as it happens. */
  writeLog(line: string): void;
  /** The port to listen on; 0 lets the system pick a free one. */
  port: number;
  bind?: string | undefined;
};

/** The served facade, with the token every request carries. */
export type LocalUi = ServedUi & { token: string };

export async function serveLocalUi(
  settings: LocalUiSettings,
): Promise<LocalUi> {
  const events = createEventChannel();
  const lines: string[] = [];
  const log = (message: string) => {
    lines.push(message);
    settings.writeLog(message);
  };
  const uiState = createFileUiState(settings.folders);
  const facade = localFacade(settings, uiState, settings.host(log), {
    post: (event, payload) => events.post(event, payload),
    log,
    readLog: async () => lines.join("\n"),
  });
  const token = randomBytes(32).toString("base64url");
  const served = await serveUi({
    facade,
    events,
    projectDir: settings.projectDir,
    token,
    port: settings.port,
    bind: settings.bind,
    uiState,
  });
  const sweep = setInterval(
    () => void facade.sweepSessions(),
    SESSIONS_EVERY_MS,
  );
  return {
    ...served,
    token,
    close: async () => {
      clearInterval(sweep);
      await served.close();
    },
  };
}

function localFacade(
  settings: LocalUiSettings,
  uiState: ViewHost["uiState"],
  { workspaces, observation, navigation }: UiHost,
  channel: Pick<ViewHost, "post" | "log" | "readLog">,
): UiFacade {
  const host: ViewHost = {
    workspaces: serverProjectWorkspaces(workspaces, settings.projectDir),
    uiState,
    userSettings: createFileUserSettings(settings.folders),
    agentSettings: fileAgentSettings,
    navigation,
    status: null,
    ...channel,
  };
  return createUiFacade(
    host,
    uiProjectServices({
      uiState,
      observation,
      agents: settings.agents,
      runnerOf: settings.runnerOf,
      cli: settings.cli,
    }),
  );
}

/**
 * The server serves one project (story portable-views/080): a request without a project means
 * the server's project, not the workspace the host shows in front, which may hold another one.
 * Of several workspaces of the project folder the one in front is meant.
 */
function serverProjectWorkspaces(
  workspaces: Workspaces,
  projectDir: string,
): Workspaces {
  return {
    list: () => workspaces.list(),
    async focused() {
      const own = (await workspaces.list()).filter(
        ({ path }) => path === projectDir,
      );
      const [first] = own;
      if (first === undefined)
        throw new WorkspaceNotFoundError({
          problem: "not-listed",
          path: projectDir,
        });
      if (own.length === 1) return first;
      const shown = await shownWorkspace(workspaces);
      return own.find(({ id }) => id === shown?.id) ?? first;
    },
  };
}

/** The workspace the host shows in front, null when it shows none of its workspaces. */
async function shownWorkspace(
  workspaces: Workspaces,
): Promise<Workspace | null> {
  try {
    return await workspaces.focused();
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError) return null;
    throw error;
  }
}

/** Without a host binding: the project's folder is the one workspace, and no agent is observed. */
export function projectFolderHost(projectDir: string): UiHost {
  const workspace = projectWorkspace(projectDir);
  return {
    workspaces: {
      list: async () => [workspace],
      focused: async () => workspace,
    },
    observation: unobserved,
    navigation: null,
  };
}

/** The project's folder as the one workspace the server shows. */
function projectWorkspace(projectDir: string): Workspace {
  return {
    id: projectDir,
    path: projectDir,
    name: basename(projectDir),
    branch: null,
  };
}

const unobservable = () =>
  new SessionObservationError(
    "oxo ui observes no terminals without a host adapter. Read or focus the terminal in the program that runs it.",
  );

/**
 * Without a host adapter no agent is observed: the server sees none, cannot rule out an open
 * terminal (so a single session stays listed) and reads no terminal.
 */
const unobserved: SessionObservation = {
  agents: async () => [],
  terminals: async () => ({ terminals: [], truncated: true }),
  read: () => Promise.reject(unobservable()),
  focus: () => Promise.reject(unobservable()),
  onStateChange: () => {},
};
