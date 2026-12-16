import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { delimiter, join } from "node:path";
import type { AgentCatalog } from "../agent-catalog.contract/index.ts";
import type {
  AgentLaunch,
  CompanionLaunch,
  Measured,
  RunFacade,
  Runner,
  StartedAgent,
  UserMessage,
} from "../runner.contract/index.ts";
import { RunnerError, unavailableSession } from "../runner.contract/index.ts";
import type { SessionObservation } from "../session-observation.contract/index.ts";
import { agentArgv, isStartedAgent, startedAgents } from "./agent-command.ts";
import { hcCli, hcLines } from "./hc.ts";
import {
  createHerdrSessionObservation as createObservation,
  type HerdrObservationSettings,
} from "./session-observation.ts";
import {
  createHerdrSessions as createSessions,
  defaultAgent,
  type HerdrSessions,
  ownSession,
  stateOf,
  worktreeBranch,
} from "./sessions.ts";
import { terminalStatusOf } from "./status.ts";
import {
  executionOf,
  messagesOf,
  type WorkerSession,
} from "./task-execution.ts";

// The herdr desktop app as a runner that only supervises agents, through herdr-core's CLI `hc`
// (docs/herdr-facts.md, docs/components.md "runner.herdr"): it starts agents in terminals of the
// core, and the shared task graph keeps the run's tasks in the run store. It also observes the
// agents of the app's spaces for the views.

type HerdrSessionSettings = {
  /** herdr-core's CLI, `hc` on PATH in a terminal of the app. */
  cli: string;
  /** The project's repository, where new worktrees branch off. */
  repoDir: string;
  /** The folder new worktrees go into. */
  worktreesDir: string;
  agents: AgentCatalog;
};

/** herdr's agent sessions, for the shared task graph and the runner. */
export function createHerdrSessions({
  cli,
  ...settings
}: HerdrSessionSettings): HerdrSessions {
  return createSessions({ hc: hcCli(cli), ...settings });
}

export { type Hc, type HcLines, HcRefusal, hcCli } from "./hc.ts";

/**
 * The agents and terminals of the herdr app's spaces; without `hc` and `hcLines` it calls
 * herdr-core's CLI `hc` on PATH.
 */
export function createHerdrSessionObservation({
  hc = hcCli("hc"),
  hcLines: lines = hcLines("hc"),
  ...settings
}: Omit<HerdrObservationSettings, "hc" | "hcLines"> &
  Partial<
    Pick<HerdrObservationSettings, "hc" | "hcLines">
  >): SessionObservation {
  return createObservation({ hc, hcLines: lines, ...settings });
}

/** The task graph that carries the runs over the sessions, and the worker session of each task. */
export type RunGraph = RunFacade & {
  workerSessions(
    runId: string,
    taskIds: string[],
  ): Promise<Map<string, WorkerSession>>;
};

type HerdrRunnerSettings = {
  split(session: string, argv: string[]): Promise<string | null>;
  sessions: HerdrSessions;
  graph: RunGraph;
  agents: AgentCatalog;
};

export function createHerdrRunner({
  sessions,
  graph,
  split,
  agents,
}: HerdrRunnerSettings): Runner {
  const launch = (request: AgentLaunch) => launchAgent(sessions, request);
  return {
    create: graph.create,
    runBranch: worktreeBranch,
    runOf: graph.runOf,
    runsOf: graph.runsOf,
    tasksOf: graph.tasksOf,
    addTasks: graph.addTasks,
    readyTasks: graph.readyTasks,
    startWorker: graph.startWorker,
    coordinatorWait: (waitCommand) =>
      `When the current item has no more ready tasks and workers are still running, block in \`${waitCommand}\` and act on its events. If it returns no events, run it again.`,
    waitForWorkers: graph.waitForWorkers,
    finishTask: graph.finishTask,
    askCoordinator: graph.askCoordinator,
    answerQuestion: graph.answerQuestion,
    ownSession,
    coordinatorClosed: async (handle) =>
      stateOf(handle, await sessions.terminal(handle)).kind === "ended",
    taskExecutions: (runId, taskIds) =>
      perWorker(graph, sessions, runId, taskIds, (worker, terminal) =>
        executionOf(agents, worker, terminal),
      ),
    userMessages: (runId, taskIds) =>
      userMessages(graph, sessions, agents, runId, taskIds),
    launchCompanion: (request) =>
      launchCompanion(sessions, agents, split, request),
    launchAgent: launch,
    launchAgentInWorktree: async ({
      item,
      base,
      prepareWorktree,
      ...launchRequest
    }) => {
      const worktree = await sessions.createWorktree({ item, base });
      await prepareWorktree?.(worktree.path);
      const started = await launch({
        ...launchRequest,
        workspace: worktree.path,
      });
      return { ...started, worktree };
    },
    installedAgents,
    startCoordinator: async ({ worktree, brief, agent, model, effort }) =>
      launch({ workspace: worktree, prompt: brief, agent, model, effort }),
    defaultAgent,
  };
}

async function launchCompanion(
  sessions: HerdrSessions,
  agents: AgentCatalog,
  split: HerdrRunnerSettings["split"],
  request: CompanionLaunch,
) {
  const { session, prompt } = request;
  const terminal = await sessions.terminal(session);
  if (!terminal) throw unavailableSession(session);
  const state = terminalStatusOf(terminal, "get");
  if (state.kind === "finished" || !state.agent)
    throw unavailableSession(session);
  const app = state.agent.reported.app;
  if (typeof app !== "string") throw unavailableSession(session);
  const agent = agents.agentSkills(
    request.agent ?? (app === "claude-code" ? "claude" : app),
  ).name;
  if (!isStartedAgent(agent))
    throw new RunnerError(
      "agent_not_started",
      `The herdr runner cannot start ${agent}. Choose ${startedAgents.join(" or ")}.`,
    );
  const launch = { ...request, agent, model: null, effort: null };
  const argv = agentArgv(
    { ...launch, prompt: agents.inSkillSyntax(agent, prompt) },
    process.env.PATH,
  );
  const handle = await split(session, inFolder(request.workspace, argv));
  if (handle !== null) return { handle, beside: true };
  return { ...(await launchAgent(sessions, launch)), beside: false };
}

/** A split takes no folder and opens in the neighbor's (docs/herdr-facts.md, "Companion split"). */
function inFolder(folder: string, argv: string[]): string[] {
  return ["sh", "-c", 'cd "$1" && shift && exec "$@"', "sh", folder, ...argv];
}

async function launchAgent(
  sessions: HerdrSessions,
  { workspace, agent, model, effort, prompt }: AgentLaunch,
): Promise<StartedAgent> {
  const handle = await sessions.launch(
    { workspace, agent, model, effort, prompt },
    "own",
  );
  return { handle };
}

async function perWorker<Value>(
  graph: RunGraph,
  sessions: HerdrSessions,
  runId: string,
  taskIds: string[],
  read: (
    worker: WorkerSession,
    terminal: Record<string, unknown> | null,
  ) => Promise<Value>,
): Promise<Map<string, Value>> {
  const found = new Map<string, Value>();
  for (const [taskId, worker] of await graph.workerSessions(runId, taskIds)) {
    found.set(
      taskId,
      await read(worker, await sessions.terminal(worker.session)),
    );
  }
  return found;
}

async function userMessages(
  graph: RunGraph,
  sessions: HerdrSessions,
  agents: AgentCatalog,
  runId: string,
  taskIds: string[],
): Promise<Map<string, Measured<UserMessage[]>>> {
  const read = await perWorker(
    graph,
    sessions,
    runId,
    taskIds,
    (worker, terminal) => messagesOf(agents, worker, terminal),
  );
  return new Map(
    taskIds.map((taskId) => [
      taskId,
      read.get(taskId) ?? { unavailable: "no worker took the task" },
    ]),
  );
}

/** The agents herdr starts for oxolotl whose program PATH finds, as the core gets PATH from oxo. */
async function installedAgents(): Promise<string[]> {
  const folders = (process.env.PATH ?? "").split(delimiter).filter(Boolean);
  const found: string[] = [];
  for (const agent of startedAgents) {
    if (await onPath(agent, folders)) found.push(agent);
  }
  return found;
}

async function onPath(program: string, folders: string[]): Promise<boolean> {
  for (const folder of folders) {
    try {
      await access(join(folder, program), constants.X_OK);
      return true;
    } catch (error) {
      if (!isAbsent(error)) throw error;
    }
  }
  return false;
}

/** A PATH folder may be missing, hold no such program, or hold one this user cannot run. */
function isAbsent(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    ["ENOENT", "ENOTDIR", "EACCES"].includes(String(error.code))
  );
}
