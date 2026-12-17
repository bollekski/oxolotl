// The project's services of the UI facade, alike for every host that carries the views: the files
// of the project, its work store and runs, the agents' activity, and the runner the host names.

import { realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import {
  contextFile,
  pipelinesDir,
  settingsExtension,
  stepExtension,
  stepsDir,
} from "../../cross-cutting/product.model/index.ts";
import { DocumentStoreError } from "../../data/document-store.contract/index.ts";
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
  type AgentHookWorker,
  actionsOf,
  commitTimes,
  createGitRunCheckouts,
  isRunBranchMerged,
  runBranchTip,
  startedRuns,
} from "../../data/run-checkouts.git/index.ts";
import { WorkStoreError } from "../../data/work-store.contract/index.ts";
import { buildAt } from "../../data/work-store.markdown/index.ts";
import { createSocketAgentActivity } from "../../logic/agent-activity.socket/index.ts";
import type { AgentCatalog } from "../../logic/agent-catalog.contract/index.ts";
import { createAgentFocus } from "../../logic/agent-focus/index.ts";
import { createPipelines, createSessions } from "../../logic/pipeline/index.ts";
import {
  MissingPipelinesError,
  type Runs,
  type Sessions,
} from "../../logic/pipeline.contract/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import { readScaleValues } from "../../logic/scale/index.ts";
import type { SessionObservation } from "../../logic/session-observation.contract/index.ts";
import { createStages } from "../../logic/stages/index.ts";
import { deliveryOf } from "../../logic/work/index.ts";
import type { Work } from "../../logic/work.contract/index.ts";
import { WorkError } from "../../logic/work.contract/index.ts";
import {
  createProjectRuns,
  localMinute,
  projectDocumentsOf,
  projectEvolution,
  statOf,
  workOf,
  workStoreOf,
} from "../composition/index.ts";
import {
  companionPrompt,
  projectSkillService,
} from "../project-skills/index.ts";
import { BrokenMapSettingsError, readMapSettings } from "../ui-facade/index.ts";
import {
  DEFAULT_MAP_SETTINGS,
  type IndexedRun,
  type ProjectServices,
  type ProjectSettingsView,
  type RequirementsProject,
  type UncommittedAnswer,
  WATCH_RENEWAL_MS,
  type WorkList,
} from "../ui-facade.contract/index.ts";
import type { UiState } from "../ui-state.contract/index.ts";
import { activityFolder } from "../ui-state.json/index.ts";
import { UserSettingsError } from "../user-settings.contract/index.ts";
import { createRunSettings } from "../user-settings.json/index.ts";
import {
  createWorkWatches,
  type SettingsFolder,
  type WatchedStore,
} from "../work-watch/index.ts";

/** How long a burst of changes, such as a branch switch, stays quiet before the editor hears it. */
const QUIET_MS = 100;

/** What the services take from the host that carries the views. */
export type UiServicesHost = {
  /** Where the host keeps the views' state, such as the map settings a watch reads. */
  uiState: UiState;
  observation: SessionObservation;
  /** What oxolotl knows of the agents it starts. */
  agents: AgentCatalog;
  /** The runner that starts the project's runs and agents. */
  runnerOf(projectDir: string): Runner;
  agentHookWorker?: AgentHookWorker;
  /** How a brief calls the CLI. */
  cli(): string;
};

/** The project's services of the facade over the files of the project and the given runner. */
export function uiProjectServices(host: UiServicesHost): ProjectServices {
  const { observation, agents } = host;
  const runSettings = createRunSettings();
  const pipelinesOf = (projectDir: string) =>
    createPipelines(createJsonProjectSettings({ projectDir }));
  return {
    workList: readWorkList,
    watches: (changed) =>
      createWorkWatches({
        workStoreOf: (projectDir) => watchedStoreOf(host.uiState, projectDir),
        unwatchable: (error) =>
          error instanceof WorkStoreError ||
          error instanceof ProjectSettingsError,
        settingsOf,
        changed,
        quietMs: QUIET_MS,
        expiryMs: 3 * WATCH_RENEWAL_MS,
      }),
    locationOf: async (projectDir, id) =>
      (await workIn(projectDir)).locationOf(id),
    workOf: workIn,
    requirementsOf: requirementsProject,
    pipelinesOf,
    runsOf: (projectDir) => runsOf(host, projectDir),
    recordedRunsOf: (projectDir) => recordedRunsOf(host, projectDir),
    actionsOf,
    sessionsOf: (projectDir) => sessionsOf(host, projectDir),
    runnerOf: (projectDir) => host.runnerOf(projectDir),
    isRunBranchMerged,
    unmetInRun,
    runSettings,
    settingsOf: async (dir) =>
      settingsView(dir, await runSettings.worktree(dir)),
    evolutionOf: async (projectDir) =>
      projectEvolution({
        projectDir,
        settings: createJsonProjectSettings({ projectDir }),
        runner: host.runnerOf(projectDir),
        work: await workIn(projectDir),
      }),
    skills: projectSkillService({
      agents,
      pipelinesOf,
      defaultAgent: (projectDir) => host.runnerOf(projectDir).defaultAgent,
    }),
    companionPrompt,
    cli: () => host.cli(),
    now: localMinute,
    agents,
    focusOf: createAgentFocus,
    observation,
    activity: createSocketAgentActivity({
      folder: activityFolder({
        platform: process.platform,
        home: homedir(),
        env: process.env,
      }),
    }),
    unreadable: isUnreadableStore,
  };
}

/** The work store a watch follows, refreshed as often as the project's map settings say. */
async function watchedStoreOf(
  uiState: UiState,
  projectDir: string,
): Promise<WatchedStore> {
  const selection = await workSelectionOf(projectDir);
  if (typeof selection === "string")
    return watchedStore(projectDir, selection, 0);
  const settings = await readMapSettings(uiState, projectDir).catch(
    (error: unknown) => {
      if (error instanceof BrokenMapSettingsError) return DEFAULT_MAP_SETTINGS;
      throw error;
    },
  );
  return watchedStore(projectDir, selection, settings.refreshSeconds * 1_000);
}

async function settingsView(
  projectDir: string,
  worktree: boolean,
): Promise<ProjectSettingsView> {
  const { stage, scale, docsFolder, ...project } =
    await readProjectSettings(projectDir);
  const [stages, pipelines] = await Promise.all([
    createStages({
      settings: { stageSettings: async () => stage },
      documents: projectDocumentsOf(projectDir, {
        docsFolder: async () => docsFolder,
      }),
    }).status(),
    createJsonProjectSettings({ projectDir }).pipelines(),
  ]);
  return {
    ...project,
    worktree,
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

/** The single agent sessions of the project. */
async function sessionsOf(
  host: UiServicesHost,
  projectDir: string,
): Promise<Sessions> {
  const settings = createJsonProjectSettings({ projectDir });
  return createSessions({
    work: await workIn(projectDir),
    pipelines: createPipelines(settings),
    settings,
    runner: host.runnerOf(projectDir),
    checkouts: createGitRunCheckouts({ projectDir }),
    cli: host.cli(),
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

/** The runs of the project, composed like `run start` of the CLI. */
async function runsOf(host: UiServicesHost, projectDir: string): Promise<Runs> {
  return createProjectRuns({
    projectDir,
    work: await workIn(projectDir),
    settings: createJsonProjectSettings({ projectDir }),
    runner: host.runnerOf(projectDir),
    agentHookWorker: host.agentHookWorker,
    agents: host.agents,
    cli: host.cli(),
    workAt: workIn,
  });
}

/** Records lie in the clone's git config, which other checkouts and runners share. */
export async function recordedRunsOf(
  host: Pick<UiServicesHost, "runnerOf">,
  projectDir: string,
): Promise<IndexedRun[]> {
  if ((await statOf(join(projectDir, ".git"))) === null) return [];
  const checkout = await realpath(projectDir);
  const runner = host.runnerOf(projectDir).name;
  return (await startedRuns(projectDir))
    .filter((run) => run.checkout === checkout && run.start.runner === runner)
    .map(({ runId, branches, coordinator, start }) => ({
      runId,
      items: start.items,
      pipeline: start.pipeline,
      worktree: branches !== null,
      coordinator,
      started: start.started,
      merged: false,
    }));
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

export async function unmetInRun(
  projectDir: string,
  runId: string,
  items: string[],
) {
  const selection = await workSelectionOf(projectDir);
  if (typeof selection !== "string") return [];
  const tip = await runBranchTip(projectDir, runId);
  if (tip === null) return [];
  const settings = {
    projectDir,
    workDir: selection,
    checkouts: createGitRunCheckouts({ projectDir }),
  };
  const unmet: string[] = [];
  for (const id of items) {
    const build = await buildAt(settings, id, tip);
    if (build && deliveryOf(build.facts, build.criteria) === "unmet")
      unmet.push(id);
  }
  return unmet;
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
    const list = await work.list();
    return list.items.length === 0 && list.board.debts.length === 0
      ? { kind: "empty", workDir, ...capability }
      : {
          kind: "content",
          ...capability,
          project: basename(projectDir),
          ...list,
          board: {
            debts: list.board.debts,
            pipelines: list.board.pipelines,
            deliveredAt: (await statOf(join(projectDir, ".git")))
              ? await commitTimes(projectDir, list.board.revisions)
              : {},
          },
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
    error instanceof UserSettingsError ||
    error instanceof RunCheckoutError ||
    error instanceof ProjectSettingsError ||
    error instanceof MissingPipelinesError ||
    error instanceof DocumentStoreError ||
    error instanceof WorkError
  );
}
