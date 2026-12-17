// What the map shows live (docs/domain-model.md, "Runs"): the workers that hold a task of the
// project's runs, which the index in the UI state names, and the agents the host runs in the
// project's workspace with the work item each one works on; a peek into a terminal and a way to
// bring it to the front.
import type { AgentFocus } from "../../logic/agent-focus.contract/index.ts";
import {
  type HeldTask,
  type KnownRun,
  PipelineError,
} from "../../logic/pipeline.contract/index.ts";
import {
  ObservationDeniedError,
  type ObservedAgent,
  type SessionObservation,
  SessionObservationError,
} from "../../logic/session-observation.contract/index.ts";
import {
  type IndexedRun,
  isHostRefusal,
  type LiveWork,
  type Navigation,
  type PeekRequest,
  type TerminalFocus,
  type TerminalPeek,
  type TerminalRequest,
} from "../ui-facade.contract/index.ts";
import type { Workspace } from "../workspaces.contract/index.ts";
import { projectWorkspaces } from "../workspaces.contract/index.ts";
import { type UiContext, withoutNavigation } from "./context.ts";
import {
  brokenRunIndexCause,
  type IsUnreadableStore,
  type RecordedRunsOf,
  type RunsOf,
  syncRunIndex,
} from "./run.ts";
import {
  BrokenSessionsError,
  type SessionRecord,
  type SessionTracker,
} from "./sessions.ts";
import { projectAgents } from "./workspace.ts";

type LiveWorkers = Extract<LiveWork, { kind: "live" }>["workers"];
type LiveAgents = Extract<LiveWork, { kind: "live" }>["agents"];

/** Where the live state of a project comes from. */
export type LiveSources = {
  runsOf: RunsOf;
  recordedRunsOf: RecordedRunsOf;
  unreadable: IsUnreadableStore;
  focus: Pick<AgentFocus, "place">;
  sessions: Pick<SessionTracker, "running">;
  observation: Pick<SessionObservation, "agents">;
};

/** The workers and agents of the project in `projectDir`, whose workspace is `workspace`. */
export async function liveWork(
  ui: UiContext,
  projectDir: string,
  workspace: Workspace,
  sources: LiveSources,
): Promise<LiveWork> {
  const [workers, agents] = await Promise.all([
    workersOf(ui, projectDir, workspace, sources),
    agentsOf(ui, projectDir, workspace, sources),
  ]);
  return { kind: "live", workers, agents };
}

async function workersOf(
  ui: UiContext,
  projectDir: string,
  workspace: Workspace,
  sources: LiveSources,
): Promise<LiveWorkers> {
  try {
    const index = await syncRunIndex(
      ui.uiState,
      projectDir,
      sources.recordedRunsOf,
    );
    if (index === null)
      return {
        kind: "error",
        cause: brokenRunIndexCause(projectDir),
      };
    if (index.length === 0) return { kind: "workers", workers: [] };
    const workspaces = await ui.workspaces.list();
    const agents = await projectAgents(
      sources.observation,
      projectWorkspaces(workspaces, workspace),
    );
    const runs = await sources.runsOf(projectDir);
    const tasks = await runs.atWork(knownRuns(index), heldTasks(agents));
    const states = new Map(
      agents.flatMap(({ terminal, state }) =>
        terminal === null ? [] : [[terminal, state] as const],
      ),
    );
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
      error instanceof PipelineError ||
      sources.unreadable(error) ||
      error instanceof SessionObservationError ||
      isHostRefusal(error)
    )
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** Each item of the indexed runs, oldest run first. */
function knownRuns(index: IndexedRun[]): KnownRun[] {
  return index.flatMap(({ runId, items, pipeline }) =>
    items.map((story) => ({ story, runId, pipeline })),
  );
}

/** The tasks agents in a terminal hold. */
function heldTasks(agents: ObservedAgent[]): HeldTask[] {
  return agents.flatMap(({ terminal, task }) =>
    terminal === null || task === null
      ? []
      : [{ title: task, worker: terminal }],
  );
}

/**
 * The agents of the project's workspace, and those of its single sessions, which may work in
 * another workspace: of a worktree, or of the same folder.
 */
async function agentsOf(
  ui: UiContext,
  projectDir: string,
  workspace: Workspace,
  { focus, sessions, observation }: LiveSources,
): Promise<LiveAgents> {
  try {
    const agents = await observation.agents(workspace.id);
    const elsewhere = await sessionAgents(
      ui,
      observation,
      workspace,
      await runningOrNone(ui, sessions, projectDir),
    );
    return {
      kind: "agents",
      agents: [...agents, ...elsewhere].map(
        ({ terminal, title, agent, state }) => {
          const place =
            terminal === null
              ? { item: null, problem: null }
              : focus.place(terminal);
          return {
            terminal,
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
    if (error instanceof SessionObservationError || isHostRefusal(error))
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/**
 * The project's running sessions; why they cannot be read shows through `sessions.list` and hides
 * none of the agents here.
 */
async function runningOrNone(
  ui: UiContext,
  sessions: LiveSources["sessions"],
  projectDir: string,
): Promise<SessionRecord[]> {
  try {
    return await sessions.running(projectDir);
  } catch (error) {
    if (
      !(
        error instanceof BrokenSessionsError ||
        error instanceof SessionObservationError ||
        isHostRefusal(error)
      )
    )
      throw error;
    ui.log(error.message);
    return [];
  }
}

/**
 * The agents in the terminals of the sessions that the project's workspace does not report: those in
 * another workspace of its folder or of a session's folder.
 */
async function sessionAgents(
  ui: UiContext,
  observation: Pick<SessionObservation, "agents">,
  workspace: Workspace,
  sessions: SessionRecord[],
): Promise<ObservedAgent[]> {
  if (sessions.length === 0) return [];
  const folders = new Set(sessions.map((session) => session.folder));
  const terminals = new Set(sessions.map((session) => session.terminal));
  const workspaces = await ui.workspaces.list();
  const listed = await Promise.all(
    workspaces
      .filter((other) => other.id !== workspace.id && folders.has(other.path))
      .map(({ id }) => observation.agents(id)),
  );
  return listed
    .flat()
    .filter(({ terminal }) => terminal !== null && terminals.has(terminal));
}

/** Brings the terminal's tab to the front in the host's window. */
export async function focusTerminal(
  navigation: Navigation | null,
  { terminal }: TerminalRequest,
): Promise<TerminalFocus> {
  if (navigation === null)
    return {
      kind: "error",
      cause: withoutNavigation("Switch to the agent's terminal yourself."),
    };
  try {
    return (await navigation.focusTerminal(terminal))
      ? { kind: "focused" }
      : { kind: "not-focused" };
  } catch (error) {
    if (error instanceof SessionObservationError || isHostRefusal(error))
      return { kind: "error", cause: error.message };
    throw error;
  }
}

/** The terminal's newest lines as plain text. */
export async function peekTerminal(
  observation: Pick<SessionObservation, "read">,
  { terminal, lines }: PeekRequest,
): Promise<TerminalPeek> {
  try {
    const read = await observation.read(terminal, lines);
    return { kind: "lines", lines: read.lines, truncated: read.truncated };
  } catch (error) {
    if (error instanceof ObservationDeniedError) return { kind: "denied" };
    if (error instanceof SessionObservationError)
      return { kind: "error", cause: error.message };
    throw error;
  }
}
