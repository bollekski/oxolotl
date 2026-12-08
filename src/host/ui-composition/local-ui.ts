// `oxo ui`: the UI facade of one project served on loopback, as a host without optional
// capabilities (story portable-views/080). Without a host adapter the UI state and the settings
// live in the user's folders, the one workspace is the project's folder, and no agent is observed.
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
import type { Workspace } from "../workspaces.contract/index.ts";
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

export type LocalUiSettings = {
  /** The project's folder: the root of its Git repository. */
  projectDir: string;
  folders: UserFolders;
  agents: AgentCatalog;
  runnerOf(projectDir: string): Runner;
  /** How a brief calls the CLI. */
  cli(): string;
  /** Where the server writes its log as it happens. */
  writeLog(line: string): void;
  /** The port to listen on; 0 lets the system pick a free one. */
  port: number;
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
  const facade = localFacade(settings, {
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
  channel: Pick<ViewHost, "post" | "log" | "readLog">,
): UiFacade {
  const uiState = createFileUiState(settings.folders);
  const workspace = projectWorkspace(settings.projectDir);
  const host: ViewHost = {
    workspaces: {
      list: async () => [workspace],
      focused: async () => workspace,
    },
    uiState,
    userSettings: createFileUserSettings(settings.folders),
    agentSettings: fileAgentSettings,
    navigation: null,
    status: null,
    ...channel,
  };
  return createUiFacade(
    host,
    uiProjectServices({
      uiState,
      observation: unobserved,
      agents: settings.agents,
      runnerOf: settings.runnerOf,
      cli: settings.cli,
    }),
  );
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
