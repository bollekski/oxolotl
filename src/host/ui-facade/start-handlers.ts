// The worker's answers to the requests of the dialog "Start" and its single sessions. A run over
// the item starts with `runs.start` (runs-handlers.ts).
import type { ModelCatalog } from "../../logic/agent-catalog.contract/index.ts";
import {
  type AgentSetup,
  MissingPipelinesError,
  type Pipeline,
  PipelineError,
  type Pipelines,
  type Sessions,
} from "../../logic/pipeline.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import { SessionObservationError } from "../../logic/session-observation.contract/index.ts";
import { WorkError } from "../../logic/work.contract/index.ts";
import type { SkillService } from "../ui-facade.contract/index.ts";
import {
  type AgentPick,
  isHostRefusal,
  type PipelineLine,
  parseProjectRequest,
  parseSessionLaunchRequest,
  parseStartSettingsRequest,
  type SessionLaunch,
  type SessionLaunchRequest,
  type SessionsList,
  type StartPipelines,
  type StartSettings,
  type StartTalk,
  type StepPrompts,
  startRequests,
} from "../ui-facade.contract/index.ts";
import { WorkspaceNotFoundError } from "../workspaces.contract/index.ts";
import { agentOffers } from "./agent-offers.ts";
import { sessionDefaults } from "./agent-settings.ts";
import type { PipelinesOf } from "./compose.ts";
import type { UiContext } from "./context.ts";
import type { IsUnreadableStore, RunsOf } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import { BrokenSessionsError, type SessionTracker } from "./sessions.ts";
import { handleInProject, workspaceOf } from "./workspace.ts";

/** What these answers need of the project; index.ts binds it from ProjectServices. */
export type StartStore = {
  skills: Pick<SkillService, "prepare">;
  pipelinesOf: PipelinesOf;
  runnerOf: RunnerOf;
  /** What oxolotl knows of the agents the runner starts. */
  agents: ModelCatalog;
  runsOf: RunsOf;
  sessionsOf(projectDir: string): Promise<Sessions>;
  unreadable: IsUnreadableStore;
  sessions: SessionTracker;
};

export function handleStartRequests(ui: UiContext, store: StartStore): void {
  const handle = handleInProject(ui);

  handle(startRequests.startPipelines, parseProjectRequest, (dir) =>
    pipelinesWithAgents(dir, store),
  );
  handle(
    startRequests.startSettings,
    parseStartSettingsRequest,
    (dir, { item }) => settingsOf(ui, dir, item, store),
  );
  handle(
    startRequests.startTalk,
    parseStartSettingsRequest,
    async (dir, { item }): Promise<StartTalk> => {
      const runner = store.runnerOf(dir);
      const [agents, defaults] = await Promise.all([
        agentOffers(runner, store.agents),
        sessionDefaults(ui, runner.defaultAgent, item),
      ]);
      return { kind: "talk", agents, defaults };
    },
  );
  handle(
    startRequests.sessionLaunch,
    parseSessionLaunchRequest,
    (dir, request) => launch(ui, dir, request, store),
  );
  handle(startRequests.sessionsList, parseProjectRequest, (dir) =>
    sessionsList(dir, store),
  );
}

async function pipelinesWithAgents(
  projectDir: string,
  store: StartStore,
): Promise<StartPipelines> {
  const runner = store.runnerOf(projectDir);
  const [pipelines, agents] = await Promise.all([
    pipelineLines(
      store.pipelinesOf(projectDir),
      runner.defaultAgent,
      store.unreadable,
    ),
    agentOffers(runner, store.agents),
  ]);
  return pipelines.kind === "error" ? pipelines : { ...pipelines, agents };
}

async function pipelineLines(
  pipelines: Pipelines,
  defaultAgent: string,
  unreadable: IsUnreadableStore,
): Promise<
  | { kind: "pipelines"; pipelines: PipelineLine[] }
  | { kind: "error"; cause: string }
> {
  try {
    const names = await pipelines.names();
    return {
      kind: "pipelines",
      pipelines: await Promise.all(
        names.map((name) => pipelineLine(pipelines, name, defaultAgent)),
      ),
    };
  } catch (error) {
    if (error instanceof MissingPipelinesError)
      return { kind: "pipelines", pipelines: [] };
    if (unreadable(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

async function pipelineLine(
  pipelines: Pipelines,
  name: string,
  defaultAgent: string,
): Promise<PipelineLine> {
  let pipeline: Pipeline;
  try {
    pipeline = await pipelines.pipeline(name);
  } catch (error) {
    if (error instanceof PipelineError) return { name, usable: null };
    throw error;
  }
  const pickOf = ({ agent, model, effort }: AgentSetup): AgentPick => ({
    agent: agent ?? defaultAgent,
    model,
    effort,
  });
  return {
    name,
    usable: {
      coordinator: pickOf(pipeline.coordinator),
      steps: pipeline.steps.map((step) => ({
        id: step.id,
        kind: step.kind,
        ...pickOf(step),
      })),
      fix:
        pipeline.fix === null
          ? null
          : { id: pipeline.fix.id, kind: "fix", ...pickOf(pipeline.fix) },
    },
  };
}

async function settingsOf(
  ui: UiContext,
  projectDir: string,
  item: string,
  store: StartStore,
): Promise<StartSettings> {
  const { defaultAgent } = store.runnerOf(projectDir);
  const [defaults, steps] = await Promise.all([
    sessionDefaults(ui, defaultAgent, item),
    stepPrompts(projectDir, item, store),
  ]);
  return { kind: "settings", defaults, steps };
}

async function stepPrompts(
  projectDir: string,
  item: string,
  store: StartStore,
): Promise<StepPrompts> {
  try {
    const sessions = await store.sessionsOf(projectDir);
    return { kind: "prompts", prompts: await sessions.stepPrompts(item) };
  } catch (error) {
    if (error instanceof WorkError || store.unreadable(error))
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** Starts the session and keeps it; says why when the project, its files or the runner refuse it. */
async function launch(
  ui: UiContext,
  projectDir: string,
  { project, worktree, confirmation, ...request }: SessionLaunchRequest,
  store: StartStore,
): Promise<SessionLaunch> {
  try {
    const workspace = await workspaceOf(ui.workspaces, { project });
    const prepared = await store.skills.prepare(
      projectDir,
      {
        kind: "session",
        agent: request.agent,
        prompt: request.prompt,
        worktree,
      },
      confirmation,
    );
    if (prepared.kind !== "ready") return prepared;
    const sessions = await store.sessionsOf(projectDir);
    const started = await sessions.start(
      {
        ...request,
        place: worktree
          ? { kind: "worktree" }
          : { kind: "folder", path: workspace.path },
      },
      prepared.prepareWorktree,
    );
    const { item, agent, model, effort } = request;
    await store.sessions.record(projectDir, {
      terminal: started.terminal,
      folder: started.folder,
      item,
      agent,
      model,
      effort,
      started: new Date().toISOString(),
    });
    return { kind: "launched", terminal: started.terminal };
  } catch (error) {
    if (error instanceof WorkspaceNotFoundError)
      return { kind: "no-workspace", problem: error.problem };
    if (error instanceof RunnerError)
      return { kind: "runner-failed", code: error.code, cause: error.message };
    if (
      error instanceof PipelineError ||
      error instanceof WorkError ||
      store.unreadable(error)
    )
      return { kind: "refused", cause: error.message };
    throw error;
  }
}

async function sessionsList(
  projectDir: string,
  store: StartStore,
): Promise<SessionsList> {
  try {
    const running = await store.sessions.running(projectDir);
    return {
      kind: "sessions",
      sessions: running.map(({ folder: _, ended: __, ...session }) => session),
    };
  } catch (error) {
    if (
      error instanceof BrokenSessionsError ||
      error instanceof SessionObservationError ||
      isHostRefusal(error)
    )
      return { kind: "error", cause: error.message };
    throw error;
  }
}
