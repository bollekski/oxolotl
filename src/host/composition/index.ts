// What both composition roots, the CLI and the plugin worker, wire alike: the clock, the work
// store a project selects, its work and its runs.
import type { Stats } from "node:fs";
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { contextFile } from "../../cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../data/document-store.markdown/index.ts";
import type {
  ProjectContext,
  ProjectEvolutionSettings,
  ProjectSettings,
} from "../../data/project-settings.contract/index.ts";
import { runHooks } from "../../data/project-settings.contract/index.ts";
import { createJsonProjectSettings } from "../../data/project-settings.json/index.ts";
import {
  type AgentHookWorker,
  createGitRunCheckouts,
  createRunHooks,
} from "../../data/run-checkouts.git/index.ts";
import { createGitRunReports } from "../../data/run-reports.git/index.ts";
import type { WorkStore } from "../../data/work-store.contract/index.ts";
import { createGitHubWorkStore } from "../../data/work-store.github/index.ts";
import {
  createMarkdownRecordReader,
  createMarkdownWorkStore,
} from "../../data/work-store.markdown/index.ts";
import type { AgentCatalog } from "../../logic/agent-catalog.contract/index.ts";
import { createEvolution } from "../../logic/evolution/index.ts";
import type { Evolution } from "../../logic/evolution.contract/index.ts";
import {
  coordinatorEvents,
  createPipelines,
  createRuns,
} from "../../logic/pipeline/index.ts";
import type { Runs } from "../../logic/pipeline.contract/index.ts";
import type { Runner } from "../../logic/runner.contract/index.ts";
import { createWork } from "../../logic/work/index.ts";
import type { Work } from "../../logic/work.contract/index.ts";
import { createFileUserSettings } from "../user-settings.json/index.ts";

const pad = (value: number) => String(value).padStart(2, "0");

/** Today in the local time zone as YYYY-MM-DD. */
export function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Now in the local time zone as YYYY-MM-DD HH:MM, as todos store it. */
export function localMinute(): string {
  const now = new Date();
  return `${localDate()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** How the GitHub work store reads, where a composition root asks for more than the default. */
type IssueReading = {
  readDebtCache?: true;
  refreshIntervalMs?: number;
  referencedIds?: readonly string[];
};

/** The work store the project's settings select: a folder of Markdown files or an issue tracker. */
export function workStoreOf(
  projectDir: string,
  selection: ProjectContext["work"],
  reading: IssueReading = {},
): WorkStore {
  if (typeof selection !== "string")
    return createGitHubWorkStore({
      projectDir,
      records: createMarkdownRecordReader(),
      close: selection.close ?? "oxo",
      ...reading,
    });
  return createMarkdownWorkStore({
    projectDir,
    workDir: selection,
    checkouts: createGitRunCheckouts({ projectDir }),
  });
}

type DocumentationSettings = Pick<
  ReturnType<typeof createJsonProjectSettings>,
  "docsFolder"
>;

export function projectDocumentsOf(
  projectDir: string,
  settings: DocumentationSettings,
) {
  return createMarkdownDocumentStore({
    projectDir,
    docsFolder: () => settings.docsFolder(),
  });
}

export function workOf(
  projectDir: string,
  store: WorkStore,
  settings: ProjectSettings & DocumentationSettings,
): Work {
  return createWork(
    store,
    projectDocumentsOf(projectDir, settings),
    localDate,
    settings,
  );
}

type RunsWiring = {
  projectDir: string;
  work: Work;
  settings: ProjectSettings &
    ProjectEvolutionSettings & { hooks(): Promise<unknown> };
  runner: Runner;
  agentHookWorker?: AgentHookWorker | undefined;
  /** What oxolotl knows of the agents the runner starts. */
  agents: AgentCatalog;
  /** How a run's briefs call the CLI. */
  cli: string;
  /** The work of the project in another folder, such as a run's checkout. */
  workAt(folder: string): Promise<Work>;
};

/** Evolution of the project in `projectDir`, whose coach sessions the runner starts there. */
export function projectEvolution(wiring: {
  projectDir: string;
  settings: ProjectSettings & ProjectEvolutionSettings;
  work: Work;
  runner: Runner;
}): Evolution {
  return createEvolution({
    settings: wiring.settings,
    runner: wiring.runner,
    workspace: wiring.projectDir,
    work: wiring.work,
    checkouts: createGitRunCheckouts({ projectDir: wiring.projectDir }),
  });
}

export function agentHookWorker(...args: string[]): AgentHookWorker {
  const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";
  return {
    script: fileURLToPath(
      new URL(`./hook-agent.${extension}`, import.meta.url),
    ),
    args,
  };
}

function projectHooks(
  projectDir: string,
  settings: RunsWiring["settings"],
  worker = agentHookWorker(),
) {
  return createRunHooks(
    projectDir,
    async () => {
      const user = createFileUserSettings({
        platform: process.platform,
        home: homedir(),
        env: process.env,
      });
      return [
        ...runHooks(await settings.hooks(), contextFile),
        ...runHooks(await user.get("hooks"), user.file),
      ];
    },
    worker,
  );
}

export function projectCoordinatorEvents(projectDir: string, runner: Runner) {
  return coordinatorEvents({
    runner,
    checkouts: createGitRunCheckouts({ projectDir }),
    hooks: projectHooks(projectDir, createJsonProjectSettings({ projectDir })),
  });
}

/** The runs of the project. */
export function createProjectRuns(wiring: RunsWiring): Runs {
  const { projectDir, settings } = wiring;
  return createRuns({
    hooks: projectHooks(projectDir, settings, wiring.agentHookWorker),
    work: wiring.work,
    pipelines: createPipelines(settings),
    settings,
    pipelinesAt: async (folder) =>
      createPipelines(createJsonProjectSettings({ projectDir: folder })),
    settingsAt: async (folder) =>
      createJsonProjectSettings({ projectDir: folder }),
    runner: wiring.runner,
    agents: wiring.agents,
    evolution: projectEvolution({
      projectDir,
      settings,
      work: wiring.work,
      runner: wiring.runner,
    }),
    evolutionAt: async (folder) =>
      projectEvolution({
        projectDir: folder,
        settings: createJsonProjectSettings({ projectDir: folder }),
        work: await wiring.workAt(folder),
        runner: wiring.runner,
      }),
    reports: createGitRunReports({ projectDir }),
    checkouts: createGitRunCheckouts({ projectDir }),
    workAt: wiring.workAt,
    cli: wiring.cli,
  });
}

/** The stats of `path`; null when nothing is there. */
export async function statOf(path: string): Promise<Stats | null> {
  return stat(path).catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return null;
    throw error;
  });
}
