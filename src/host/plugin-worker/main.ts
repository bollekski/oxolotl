import { execFile } from "node:child_process";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  editorMarker,
  pluginId,
} from "../../cross-cutting/product.model/index.ts";
import { createBuiltinAgentCatalog } from "../../logic/agent-catalog.builtin/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import {
  createOrcaRunner,
  createOrcaSessionObservation,
} from "../../logic/runner.orca/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import { cliMainUrl, sourceInvocation } from "../cli-invocation/index.ts";
import { agentHookWorker } from "../composition/index.ts";
import { ensureEditorMarker } from "../editor-marker/index.ts";
import { uiProjectServices } from "../ui-composition/index.ts";
import { createUiFacade } from "../ui-facade/index.ts";
import type {
  AgentSettingKeys,
  Navigation,
  ViewHost,
} from "../ui-facade.contract/index.ts";
import {
  createOrcaUiState,
  type OrcaStorageApi,
} from "../ui-state.orca/index.ts";
import { userModelsFile } from "../user-settings.json/index.ts";
import {
  createOrcaUserSettings,
  type OrcaSettingsApi,
} from "../user-settings.orca/index.ts";
import {
  createOrcaWorkspaces,
  type OrcaWorkspacesApi,
} from "../workspaces.orca/index.ts";
import { handleOpenCommand } from "./open-command.ts";
import type { OrcaHost, OrcaWorker } from "./orca.ts";
import { createOrcaStatusBar } from "./status-bar.ts";

/** How often the status bar checks for changes that send no event, such as a tab closing. */
const STATUS_EVERY_MS = 5_000;
/** How often the worker asks whether the single sessions' terminals are still open. */
const SESSIONS_EVERY_MS = 5_000;

/** The object Orca passes to `activate`: its API with workspaces, storage and settings. */
export type OrcaPluginApi = Omit<
  OrcaWorker,
  "workspaces" | "uiState" | "userSettings"
> &
  OrcaWorkspacesApi &
  OrcaStorageApi &
  OrcaSettingsApi;

/** The composition root: the UI facade over Orca's host contracts answers every panel request. */
export default function activate(host: OrcaPluginApi): void {
  const orca = hostedWorker(withLoggedRequestFailures(host));
  const observation = createOrcaSessionObservation(host);
  const facade = createUiFacade(
    viewHostOf(orca, observation),
    uiProjectServices({
      uiState: orca.uiState,
      observation,
      agents: agentCatalog,
      runnerOf,
      cli: pluginCli,
      agentHookWorker: agentHookWorker(orcaCli()),
    }),
  );
  for (const name of facade.requests)
    orca.panels.handle(name, (input) => facade.answer(name, input));
  const statusBar = facade.status;
  void statusBar.refresh();
  handleOpenCommand(orca, {
    statusBar,
    ensureMarker: ensureEditorMarker,
    openMarkerByPath,
  });
  // Orca keeps a worker with a status-bar item running; the timer alone holds no process open.
  setInterval(() => void statusBar.refresh(), STATUS_EVERY_MS).unref();
  // A closed tab sends no event (docs/orca-facts.md, "Agent states").
  setInterval(() => void facade.sweepSessions(), SESSIONS_EVERY_MS).unref();
}

/**
 * What the UI facade uses of Orca: the host contracts, both optional capabilities, the panels'
 * events and the plugin's log.
 */
export function viewHostOf(
  orca: OrcaWorker,
  observation: Pick<SessionObservation, "focus">,
): ViewHost {
  return {
    workspaces: orca.workspaces,
    uiState: orca.uiState,
    userSettings: orca.userSettings,
    agentSettings: orcaAgentSettings,
    navigation: orcaNavigation(orca.host, observation),
    status: createOrcaStatusBar(orca.host),
    post: (event, payload) => orca.panels.post(event, payload),
    log: (message) => orca.log(message),
    readLog: readPluginLog,
  };
}

/** The agents of the manifest's setting `agent`, each with the settings of its model and effort. */
const orcaAgentSettings: AgentSettingKeys = {
  claude: { model: "claudeModel", effort: "claudeEffort" },
  codex: { model: "codexModel", effort: "codexEffort" },
  // agy has no effort of its own: its model ids carry the level.
  agy: { model: "agyModel", effort: null },
};

function orcaNavigation(
  host: OrcaHost,
  observation: Pick<SessionObservation, "focus">,
): Navigation {
  return {
    focusTerminal: (terminal) => observation.focus(terminal),
    async openFile(workspaceId, path) {
      await host.call("editor.open", { workspaceId, path });
    },
    async toggleSourceControl() {
      await host.call("commands.run", {
        action: "sidebar.sourceControl.toggle",
      });
    },
  };
}

/** Orca's CLI in the worker: `orca` on its PATH may be another program (docs/orca-facts.md, "Plugin worker"). */
function orcaCli(): string {
  const binary = process.platform === "win32" ? "orca.exe" : "orca-ide";
  return join(dirname(process.execPath), "resources", "bin", binary);
}

const runOrca = promisify(execFile);

async function openMarkerByPath(projectDir: string): Promise<void> {
  await runOrca(
    orcaCli(),
    ["plugin", "open", pluginKey(), "--editor", join(projectDir, editorMarker)],
    { timeout: 10_000 },
  );
}

async function readPluginLog(): Promise<string> {
  const { stdout } = await runOrca(orcaCli(), ["plugin", "logs", pluginKey()], {
    timeout: 10_000,
    maxBuffer: 2 * 1024 * 1024,
  });
  return stdout;
}

function pluginKey(): string {
  // catalog: plugins/<publisher>.<id>/<hash>/src/host/plugin-worker/main.ts
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const keyFolder = dirname(root);
  const key = basename(keyFolder);
  const installed =
    basename(dirname(keyFolder)) === "plugins" && key.endsWith(`.${pluginId}`);
  return installed ? key : `local.${pluginId}`;
}

/**
 * How a brief calls the CLI the plugin brings: its sources in the plugin folder with Orca's
 * runtime, so a run needs no installed CLI (docs/orca-facts.md, "Plugin CLI in an agent's
 * terminal").
 */
function pluginCli(): string {
  return sourceInvocation(process.execPath, cliMainUrl);
}

/** What oxolotl knows of the agents it starts. */
const agentCatalog = createBuiltinAgentCatalog(userModelsFile);

function runnerOf(projectDir: string): Runner {
  return createOrcaRunner({
    cli: orcaCli(),
    repoDir: projectDir,
    agents: agentCatalog,
  });
}

/**
 * The worker whose requests log every error they throw, stack included: the editor shows only
 * that the plugin failed, so the log is the one place that names the cause.
 */
function withLoggedRequestFailures(orca: OrcaPluginApi): OrcaPluginApi {
  return {
    ...orca,
    log: (message) => orca.log(message),
    panels: {
      ...orca.panels,
      post: (event, payload) => orca.panels.post(event, payload),
      handle: (name, handler) =>
        orca.panels.handle(name, async (input) => {
          try {
            return await handler(input);
          } catch (error) {
            orca.log(
              `Request ${name} failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
            );
            throw error;
          }
        }),
    },
  };
}

/**
 * The worker the handlers get: Orca's API with its workspaces, storage and plugin settings behind
 * the host contracts, which only the Orca implementations call.
 */
export function hostedWorker(api: OrcaPluginApi): OrcaWorker {
  return {
    host: api.host,
    commands: api.commands,
    panels: api.panels,
    events: api.events,
    log: (message) => api.log(message),
    workspaces: createOrcaWorkspaces(api),
    uiState: createOrcaUiState(api),
    userSettings: createOrcaUserSettings(api),
  };
}
