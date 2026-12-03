// What the map shows live (docs/domain-model.md, "Runs"): the workers that hold a task of the runs
// the worker started, which its index in Orca's storage names, and the agents Orca runs in the
// project's workspace with the work item each one works on; a peek into a terminal and a way to
// bring it to the front.
import type { AgentFocus } from "../../logic/agent-focus.contract/index.ts";
import {
  PipelineError,
  type Runs,
  type TaskAtWork,
} from "../../logic/pipeline.contract/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import type {
  AgentState,
  IndexedRun,
  LiveWork,
  PeekRequest,
  TerminalFocus,
  TerminalPeek,
  TerminalRequest,
} from "../plugin-worker.contract/index.ts";
import {
  isHostRefusal,
  type ListedAgent,
  type OrcaWorker,
  type Workspace,
} from "./orca.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  type RunsOf,
  readRunIndex,
} from "./run.ts";
import {
  BrokenSessionsError,
  type SessionRecord,
  type SessionTracker,
} from "./sessions.ts";

/** Host error codes of a capability the manifest lacks or the user has not approved. */
const REFUSED = ["capability_denied", "consent_required"];

type LiveWorkers = Extract<LiveWork, { kind: "live" }>["workers"];
type LiveAgents = Extract<LiveWork, { kind: "live" }>["agents"];

/** Where the live state of a project comes from. */
export type LiveSources = {
  runsOf: RunsOf;
  unreadable: IsUnreadableStore;
  focus: Pick<AgentFocus, "place">;
  sessions: Pick<SessionTracker, "running">;
};

/** The workers and agents of the project in `projectDir`, whose Orca workspace is `workspace`. */
export async function liveWork(
  orca: OrcaWorker,
  projectDir: string,
  workspace: Workspace,
  sources: LiveSources,
): Promise<LiveWork> {
  const [workers, agents] = await Promise.all([
    workersOf(orca, projectDir, workspace, sources),
    agentsOf(orca, projectDir, workspace, sources),
  ]);
  return { kind: "live", workers, agents };
}

async function workersOf(
  orca: OrcaWorker,
  projectDir: string,
  workspace: Workspace,
  sources: LiveSources,
): Promise<LiveWorkers> {
  const index = await readRunIndex(orca.storage, projectDir);
  if (index === null)
    return {
      kind: "error",
      cause: brokenRunIndexCause(projectDir),
    };
  if (index.length === 0) return { kind: "workers", workers: [] };
  try {
    const runs = await sources.runsOf(projectDir);
    const tasks = await tasksAtWork(runs, index);
    const states =
      tasks.length === 0
        ? new Map<string, AgentState>()
        : await terminalStates(orca, workspace);
    return {
      kind: "workers",
      workers: tasks.map(({ story, step, agent, worker }) => ({
        story,
        step,
        agent,
        terminal: worker,
        state: states.get(worker) ?? null,
      })),
    };
  } catch (error) {
    if (
      error instanceof RunnerError ||
      error instanceof PipelineError ||
      sources.unreadable(error) ||
      isHostRefusal(error)
    )
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** Orca's state of each agent terminal in the project's workspaces: a run works in one of its own. */
async function terminalStates(
  orca: OrcaWorker,
  workspace: Workspace,
): Promise<Map<string, AgentState>> {
  const { workspaces } = await orca.host.call("workspace.list", {});
  const ofProject = workspaces.filter(
    (other) =>
      other.id === workspace.id ||
      (workspace.projectId != null && other.projectId === workspace.projectId),
  );
  const listed = await Promise.all(
    ofProject.map(({ id }) =>
      orca.host.call("agents.list", { workspaceId: id }),
    ),
  );
  return new Map(
    listed
      .flatMap(({ agents }) => agents)
      .flatMap(({ terminalId, state }) =>
        terminalId === null ? [] : [[terminalId, state] as const],
      ),
  );
}

/** The tasks a worker holds now, asked per pipeline: it names each task's step. */
async function tasksAtWork(
  runs: Runs,
  index: IndexedRun[],
): Promise<TaskAtWork[]> {
  const pipelines = [...new Set(index.map((run) => run.pipeline))];
  const tasks = await Promise.all(
    pipelines.map((pipeline) =>
      runs.atWork(
        index
          .filter((run) => run.pipeline === pipeline)
          .flatMap(({ runId, items }) =>
            items.map((story) => ({ story, runId })),
          ),
        pipeline,
      ),
    ),
  );
  return tasks.flat();
}

/**
 * The agents of the project's workspace, and those of its single sessions, which may work in a
 * worktree and so in a workspace of its own.
 */
async function agentsOf(
  orca: OrcaWorker,
  projectDir: string,
  workspace: Workspace,
  { focus, sessions }: LiveSources,
): Promise<LiveAgents> {
  try {
    const { agents } = await orca.host.call("agents.list", {
      workspaceId: workspace.id,
    });
    const elsewhere = await sessionAgents(
      orca,
      workspace,
      await runningOrNone(orca, sessions, projectDir),
    );
    return {
      kind: "agents",
      agents: [...agents, ...elsewhere].map(
        ({ terminalId, title, agent, state }) => {
          const place =
            terminalId === null
              ? { item: null, problem: null }
              : focus.place(terminalId);
          return {
            terminal: terminalId,
            title,
            agent,
            state,
            focus: place.item,
            focusError: place.problem,
          };
        },
      ),
    };
  } catch (error) {
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

/**
 * The project's running sessions; why they cannot be read shows through `sessions.list` and hides
 * none of the agents here.
 */
async function runningOrNone(
  orca: OrcaWorker,
  sessions: LiveSources["sessions"],
  projectDir: string,
): Promise<SessionRecord[]> {
  try {
    return await sessions.running(projectDir);
  } catch (error) {
    if (!(error instanceof BrokenSessionsError || isHostRefusal(error)))
      throw error;
    orca.log(error.message);
    return [];
  }
}

/** The agents in the terminals of the sessions that work outside the project's workspace. */
async function sessionAgents(
  orca: OrcaWorker,
  workspace: Workspace,
  sessions: SessionRecord[],
): Promise<ListedAgent[]> {
  const away = sessions.filter((session) => session.folder !== workspace.path);
  if (away.length === 0) return [];
  const folders = new Set(away.map((session) => session.folder));
  const terminals = new Set(away.map((session) => session.terminal));
  const { workspaces } = await orca.host.call("workspace.list", {});
  const listed = await Promise.all(
    workspaces
      .filter((other) => folders.has(other.path))
      .map(({ id }) => orca.host.call("agents.list", { workspaceId: id })),
  );
  return listed
    .flatMap(({ agents }) => agents)
    .filter(
      ({ terminalId }) => terminalId !== null && terminals.has(terminalId),
    );
}

/** Brings the terminal's tab to the front in Orca's window. */
export async function focusTerminal(
  orca: OrcaWorker,
  { terminal }: TerminalRequest,
): Promise<TerminalFocus> {
  try {
    const { focused } = await orca.host.call("terminal.focus", {
      terminalId: terminal,
    });
    return focused ? { kind: "focused" } : { kind: "not-focused" };
  } catch (error) {
    if (isHostRefusal(error)) return { kind: "error", cause: error.message };
    throw error;
  }
}

/** The terminal's newest lines as plain text. */
export async function peekTerminal(
  orca: OrcaWorker,
  { terminal, lines }: PeekRequest,
): Promise<TerminalPeek> {
  try {
    const read = await orca.host.call("terminal.read", {
      terminalId: terminal,
      maxLines: lines,
    });
    return { kind: "lines", lines: read.lines, truncated: read.truncated };
  } catch (error) {
    if (!isHostRefusal(error)) throw error;
    if (REFUSED.includes(error.code)) return { kind: "denied" };
    return { kind: "error", cause: error.message };
  }
}
