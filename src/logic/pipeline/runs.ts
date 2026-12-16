import type { ProjectSettings } from "../../data/project-settings.contract/index.ts";
import type {
  RunCheckouts,
  RunHooks,
} from "../../data/run-checkouts.contract/index.ts";
import type { RunReports } from "../../data/run-reports.contract/index.ts";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import type { Evolution } from "../evolution.contract/index.ts";
import type { Pipelines, Runs } from "../pipeline.contract/index.ts";
import type { Runner } from "../runner.contract/index.ts";
import type { Work } from "../work.contract/index.ts";
import { advanceRun } from "./advance.ts";
import { tasksAtWork } from "./at-work.ts";
import { deferRun, finishRun } from "./end-report.ts";
import { mergeRun } from "./merge.ts";
import { recordPoint } from "./points.ts";
import { asRefusal } from "./refusal.ts";
import { previewRuns, startRuns } from "./start.ts";

export type RunsDependencies = {
  /** The work of the project. */
  work: Work;
  /** The work of another checkout of the project, such as a run's worktree. */
  workAt: (folder: string) => Promise<Work>;
  pipelines: Pipelines;
  settings: ProjectSettings;
  /** The pipelines as configured in a checkout, including the one a worktree started from. */
  pipelinesAt: (folder: string) => Promise<Pick<Pipelines, "pipeline">>;
  /** The project settings as configured in a checkout, including the one a worktree started from. */
  settingsAt: (folder: string) => Promise<Pick<ProjectSettings, "context">>;
  runner: Runner;
  /** What oxolotl knows of the agents the runner starts: how each calls a skill. */
  agents: Pick<AgentCatalog, "skillInvocation">;
  /** Evolution of the project, whose canaries give a share of the items a candidate step. */
  evolution: Pick<Evolution, "canaries">;
  /** Evolution of the project in a checkout, such as the one a merged run started from. */
  evolutionAt: (folder: string) => Promise<Pick<Evolution, "afterMerge">>;
  reports: RunReports;
  hooks?: RunHooks;
  checkouts: RunCheckouts;
  /** The command a brief writes to call the CLI, such as its name on PATH; the host decides. */
  cli: string;
};

export function createRuns(dependencies: RunsDependencies): Runs {
  return {
    recordPoint: (input) => recordPoint(dependencies, input),
    pointsOf: (run) => asRefusal(dependencies.checkouts.pointsOf(run)),
    start: (request, prepareWorktree) =>
      startRuns(dependencies, request, prepareWorktree),
    preview: (request) => previewRuns(dependencies, request),
    merge: (runId) => mergeRun(dependencies, runId),
    advance: (item, pipeline, runId) =>
      advanceRun(dependencies, item, pipeline, runId),
    defer: (item, pipeline, runId) =>
      deferRun(dependencies, item, pipeline, runId),
    finish: (item, pipeline, runId, reason) =>
      finishRun(dependencies, item, pipeline, runId, reason),
    atWork: (runs, held) => tasksAtWork(dependencies, runs, held),
  };
}
