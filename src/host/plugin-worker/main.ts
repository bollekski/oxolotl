import { execFile } from "node:child_process";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  contextFile,
  pipelinesDir,
  pluginId,
  settingsExtension,
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import { DocumentStoreError } from "../../data/document-store.contract/index.ts";
import { createMarkdownDocumentStore } from "../../data/document-store.markdown/index.ts";
import {
  type ProjectContext,
  ProjectSettingsError,
} from "../../data/project-settings.contract/index.ts";
import {
  createJsonProjectSettings,
  readProjectSettings,
} from "../../data/project-settings.json/index.ts";
import { RunCheckoutError } from "../../data/run-checkouts.contract/index.ts";
import {
  createGitRunCheckouts,
  isRunBranchMerged,
} from "../../data/run-checkouts.git/index.ts";
import { WorkStoreError } from "../../data/work-store.contract/index.ts";
import { createBuiltinAgentCatalog } from "../../logic/agent-catalog.builtin/index.ts";
import { createAgentFocus } from "../../logic/agent-focus/index.ts";
import { createPipelines, createSessions } from "../../logic/pipeline/index.ts";
import {
  MissingPipelinesError,
  type Runs,
  type Sessions,
} from "../../logic/pipeline.contract/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import {
  createOrcaRunner,
  createOrcaSessionObservation,
} from "../../logic/runner.orca/index.ts";
import { readScaleValues } from "../../logic/scale/index.ts";
import { ScaleError } from "../../logic/scale.contract/index.ts";
import { createStages } from "../../logic/stages/index.ts";
import { StagesError } from "../../logic/stages.contract/index.ts";
import type { Work } from "../../logic/work.contract/index.ts";
import { WorkError } from "../../logic/work.contract/index.ts";
import { cliMainUrl, sourceInvocation } from "../cli-invocation/index.ts";
import {
  createProjectRuns,
  localMinute,
  statOf,
  workOf,
  workStoreOf,
} from "../composition/index.ts";
import { ensureEditorMarker } from "../editor-marker/index.ts";
import {
  DEFAULT_MAP_SETTINGS,
  events,
  type ProjectSettingsView,
  requests,
  type UncommittedAnswer,
  WATCH_RENEWAL_MS,
  type WorkChanged,
  type WorkList,
} from "../plugin-worker.contract/index.ts";
import {
  hasBundledSkill,
  installProjectSkills,
} from "../project-skills/index.ts";
import {
  createOrcaUiState,
  type OrcaStorageApi,
} from "../ui-state.orca/index.ts";
import {
  createOrcaUserSettings,
  type OrcaSettingsApi,
} from "../user-settings.orca/index.ts";
import {
  createOrcaWorkspaces,
  type OrcaWorkspacesApi,
} from "../workspaces.orca/index.ts";
import { handleRequests } from "./handlers.ts";
import { handleMap } from "./map-handlers.ts";
import { BrokenMapSettingsError, readMapSettings } from "./map-settings.ts";
import { handleOpenCommand } from "./open-command.ts";
import type { OrcaWorker } from "./orca.ts";
import { handlePipelineRequests } from "./pipelines-handlers.ts";
import { handleProjectSettings } from "./project-settings.ts";
import {
  handleRequirementRequests,
  type RequirementsProject,
} from "./requirements-handlers.ts";
import { createRunnerCache } from "./runner-reads.ts";
import { handleRunRequests } from "./runs-handlers.ts";
import { createSessionTracker } from "./sessions.ts";
import { handleStartRequests } from "./start-handlers.ts";
import { createStatusBar } from "./status-bar.ts";
import {
  createWorkWatches,
  type SettingsFolder,
  type WatchedStore,
} from "./watch.ts";

/** How long a burst of changes, such as a branch switch, stays quiet before the editor hears it. */
const QUIET_MS = 100;
/** Collects bursts of state changes within Orca's shared panel post budget. */
const AGENT_STATE_POST_MS = 250;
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

export default function activate(host: OrcaPluginApi): void {
  const orca = hostedWorker(withLoggedRequestFailures(host));
  const runnerCache = createRunnerCache(runnerOf);
  const observation = createOrcaSessionObservation(host);
  let agentStatePost: ReturnType<typeof setTimeout> | undefined;
  observation.onStateChange(() => {
    if (agentStatePost !== undefined) return;
    agentStatePost = setTimeout(() => {
      agentStatePost = undefined;
      orca.panels.post(events.agentStateChanged, {});
    }, AGENT_STATE_POST_MS).unref();
  });
  const sessions = createSessionTracker(orca, observation);
  const pipelinesOf = (projectDir: string) =>
    createPipelines(createJsonProjectSettings({ projectDir }));
  const watch = createWorkWatches({
    workStoreOf: async (projectDir) => {
      const selection = await workSelectionOf(projectDir);
      if (typeof selection === "string")
        return watchedStore(projectDir, selection, 0);
      const settings = await readMapSettings(orca.uiState, projectDir).catch(
        (error: unknown) => {
          if (error instanceof BrokenMapSettingsError)
            return DEFAULT_MAP_SETTINGS;
          throw error;
        },
      );
      return watchedStore(
        projectDir,
        selection,
        settings.refreshSeconds * 1_000,
      );
    },
    unwatchable: (error) =>
      error instanceof WorkStoreError || error instanceof ProjectSettingsError,
    settingsOf,
    changed: (project) =>
      orca.panels.post(events.workChanged, { project } satisfies WorkChanged),
    quietMs: QUIET_MS,
    expiryMs: 3 * WATCH_RENEWAL_MS,
  });
  handleRequests(orca, {
    read: async (projectDir) => {
      const work = await readWorkList(projectDir);
      if (work.kind === "error")
        orca.log(`${requests.workList}: ${work.cause}`);
      return work;
    },
    watch,
    locationOf: async (projectDir, id) =>
      (await workIn(projectDir)).locationOf(id),
    unreadable: isUnreadableStore,
  });
  orca.panels.handle(requests.pluginLog, readPluginLog);
  handleRequirementRequests(orca, {
    project: requirementsProject,
    runner: runnerOf,
    unreadable: isUnreadableStore,
    now: localMinute,
  });
  handleMap(orca, {
    focusOf: createAgentFocus,
    itemsOf: async (projectDir) => (await workIn(projectDir)).status(),
    runsOf,
    unreadable: isUnreadableStore,
    sessions,
    agentsChanged: runnerCache.agentsChanged,
    observation,
  });
  handleRunRequests(orca, {
    runsOf,
    runnerOf,
    agents: agentCatalog,
    runnerReadsOf: runnerCache.readsOf,
    isRunBranchMerged,
    workOf: workIn,
    pipelinesOf,
    unreadable: isUnreadableStore,
  });
  handleStartRequests(orca, {
    pipelinesOf,
    runnerOf,
    agents: agentCatalog,
    runsOf,
    sessionsOf,
    unreadable: isUnreadableStore,
    sessions,
  });
  handlePipelineRequests(orca, {
    pipelinesOf,
    runnerOf,
    agents: agentCatalog,
    unreadable: isUnreadableStore,
  });
  handleProjectSettings(orca, {
    read: settingsView,
    runnerOf,
    agents: agentCatalog,
    unreadable: (error) =>
      isUnreadableStore(error) ||
      error instanceof ScaleError ||
      error instanceof StagesError,
    prepareSkill: prepareOperatorSkill,
    cli: pluginCli,
  });
  const statusBar = createStatusBar(orca, observation);
  void statusBar.refresh();
  handleOpenCommand(orca, { statusBar, ensureMarker: ensureEditorMarker });
  // Orca keeps a worker with a status-bar item running; the timer alone holds no process open.
  setInterval(() => void statusBar.refresh(), STATUS_EVERY_MS).unref();
  // A closed tab sends no event (docs/orca-facts.md, "Agent states").
  setInterval(() => void sessions.sweep(), SESSIONS_EVERY_MS).unref();
}

async function prepareOperatorSkill(
  projectDir: string,
  agent: string,
  skill: string,
): Promise<void> {
  if (await hasBundledSkill(skill))
    await installProjectSkills(projectDir, [agentCatalog.agentSkills(agent)]);
}

async function settingsView(projectDir: string): Promise<ProjectSettingsView> {
  const { stage, scale, ...project } = await readProjectSettings(projectDir);
  const [stages, pipelines] = await Promise.all([
    createStages({
      settings: { stageSettings: async () => stage },
      documents: createMarkdownDocumentStore({ projectDir }),
    }).status(),
    createJsonProjectSettings({ projectDir }).pipelines(),
  ]);
  return {
    ...project,
    ...readScaleValues(scale),
    stages,
    skills: stage.skills,
    gates: [
      ...stage.verify.map(({ label, command }) => ({
        kind: "verify" as const,
        label,
        command,
        source: contextFile,
      })),
      ...pipelines.map(({ name, merge, file }) => ({
        kind: "merge" as const,
        pipeline: name,
        mode: merge,
        source: file,
      })),
    ],
  };
}

/** The single agent sessions of the project, with Orca as the runner. */
async function sessionsOf(projectDir: string): Promise<Sessions> {
  const settings = createJsonProjectSettings({ projectDir });
  return createSessions({
    work: await workIn(projectDir),
    pipelines: createPipelines(settings),
    settings,
    runner: runnerOf(projectDir),
    checkouts: createGitRunCheckouts({ projectDir }),
    cli: pluginCli(),
  });
}

async function requirementsProject(
  projectDir: string,
): Promise<RequirementsProject> {
  const selection = await workSelectionOf(projectDir);
  const workDir = typeof selection === "string" ? selection : null;
  return {
    workDir,
    work: workWith(projectDir, selection),
    uncommitted: () => uncommittedOf(projectDir, workDir),
  };
}

async function uncommittedOf(
  projectDir: string,
  workDir: string | null,
): Promise<UncommittedAnswer> {
  if (workDir === null) return { kind: "files", count: 0 };
  try {
    const files = await createGitRunCheckouts({ projectDir }).uncommitted([
      workDir,
    ]);
    return { kind: "files", count: files.length };
  } catch (error) {
    if (error instanceof RunCheckoutError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** Orca's CLI in the worker: `orca` on its PATH may be another program (docs/orca-facts.md, "Plugin worker"). */
function orcaCli(): string {
  return join(dirname(process.execPath), "resources", "bin", "orca-ide");
}

const runOrca = promisify(execFile);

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
const agentCatalog = createBuiltinAgentCatalog();

function runnerOf(projectDir: string): Runner {
  return createOrcaRunner({
    cli: orcaCli(),
    repoDir: projectDir,
    agents: agentCatalog,
  });
}

/** The runs of the project, composed like `run start` of the CLI, with Orca as the runner. */
async function runsOf(projectDir: string): Promise<Runs> {
  return createProjectRuns({
    projectDir,
    work: await workIn(projectDir),
    settings: createJsonProjectSettings({ projectDir }),
    runner: runnerOf(projectDir),
    agents: agentCatalog,
    cli: pluginCli(),
    workAt: workIn,
  });
}

async function workSelectionOf(
  projectDir: string,
): Promise<ProjectContext["work"]> {
  const { work } = await createJsonProjectSettings({ projectDir }).context();
  return work;
}

/** The ProjectContext, the pipeline files and the step files, whose change may change what the editors show. */
function settingsOf(projectDir: string): SettingsFolder[] {
  return [
    {
      folder: projectDir,
      counts: (entry) => entry === dirname(contextFile),
    },
    {
      folder: join(projectDir, dirname(contextFile)),
      counts: (entry) => entry === basename(contextFile),
    },
    {
      folder: join(projectDir, pipelinesDir),
      counts: (entry) => entry.endsWith(settingsExtension),
    },
    {
      folder: join(projectDir, stepsDir),
      counts: (entry) => entry.endsWith(stepExtension),
    },
  ];
}

function watchedStore(
  projectDir: string,
  selection: ProjectContext["work"],
  refreshIntervalMs: number,
): WatchedStore {
  const store = workStoreOf(projectDir, selection, { refreshIntervalMs });
  const key =
    typeof selection === "string"
      ? selection
      : JSON.stringify([selection.tracker, refreshIntervalMs]);
  return { key, watch: (listener) => store.watch(listener) };
}

async function readWorkList(projectDir: string): Promise<WorkList> {
  if ((await statOf(join(projectDir, contextFile))) === null)
    return { kind: "not-set-up" };
  let capability: { refreshable?: true } = {};
  try {
    const selection = await workSelectionOf(projectDir);
    const workDir = typeof selection === "string" ? selection : null;
    if (workDir === null) capability = { refreshable: true };
    if (
      workDir !== null &&
      !(await statOf(join(projectDir, workDir)))?.isDirectory()
    )
      return { kind: "empty", workDir };
    const work = workWith(projectDir, selection);
    const [status, todos, debts, frontier] = await Promise.all([
      work.status(),
      work.todos(),
      work.debts(),
      work.next(),
    ]);
    const openTodos = todos.filter((todo) => todo.done === null);
    return !status.some((item) => item.type !== "todo") &&
      openTodos.length === 0 &&
      debts.length === 0
      ? { kind: "empty", workDir, ...capability }
      : {
          kind: "content",
          ...capability,
          project: basename(projectDir),
          items: status,
          todos: openTodos,
          debts,
          frontier: frontier
            .filter((item) => item.type === "story" || item.type === "bug")
            .map((item) => item.id),
        };
  } catch (error) {
    if (isUnreadableStore(error))
      return { kind: "error", cause: error.message, ...capability };
    throw error;
  }
}

async function workIn(projectDir: string): Promise<Work> {
  return workWith(projectDir, await workSelectionOf(projectDir));
}

function workWith(projectDir: string, selection: ProjectContext["work"]): Work {
  return workOf(
    projectDir,
    workStoreOf(projectDir, selection),
    createJsonProjectSettings({ projectDir }),
  );
}

function isUnreadableStore(error: unknown): error is Error {
  return (
    error instanceof WorkStoreError ||
    error instanceof RunCheckoutError ||
    error instanceof ProjectSettingsError ||
    error instanceof MissingPipelinesError ||
    error instanceof DocumentStoreError ||
    error instanceof WorkError
  );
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
    hooks: api.hooks,
    log: (message) => api.log(message),
    workspaces: createOrcaWorkspaces(api),
    uiState: createOrcaUiState(api),
    userSettings: createOrcaUserSettings(api),
  };
}
