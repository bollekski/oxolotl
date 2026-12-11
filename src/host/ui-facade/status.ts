// The host's status: the run that works now, with the title of the task a worker holds, or none
// while no run the views started has an open coordinator terminal. A failure, such as a click on
// the status that opened no view, shows in place of the run until it is cleared. The host shows
// what this module picks (StatusDisplay); a host without the capability status shows nothing.
import type {
  SessionObservation,
  TerminalListing,
} from "../../logic/session-observation.contract/index.ts";
import {
  type IndexedRun,
  LISTED_RUNS,
  type RunningRun,
  type RunStatus,
  type StatusDisplay,
  type StatusView,
} from "../ui-facade.contract/index.ts";
import {
  projectWorkspaces,
  type Workspace,
  WorkspaceNotFoundError,
  type Workspaces,
} from "../workspaces.contract/index.ts";

/**
 * How long a burst of agents' state changes stays quiet before the status reads the host again:
 * one step of a run moves several agents at once, such as a worker that ends and the coordinator
 * it wakes.
 */
const AGENT_QUIET_MS = 100;

/** The runs started in the project in `projectDir`, oldest first; null when the index is unreadable. */
export type RunIndexOf = (projectDir: string) => Promise<IndexedRun[] | null>;

/** What the status reads: the host's workspaces and agents, the run index, and where it logs. */
export type StatusSources = {
  workspaces: Workspaces;
  observation: Pick<
    SessionObservation,
    "agents" | "terminals" | "onStateChange"
  >;
  runIndexOf: RunIndexOf;
  log(message: string): void;
};

type Running = { path: string; project: Workspace[]; run: IndexedRun };
type ListTerminals = (workspaceId: string) => Promise<TerminalListing>;

/** The status of a host without the capability: it shows nothing and reads nothing. */
export const absentStatus: RunStatus = {
  refresh: async () => {},
  showFailure: async () => {},
  clearFailure: async () => {},
};

/**
 * The status of a run in the focused project, preferring the focused workspace. Without a focused
 * workspace, the run started first across all projects shows.
 */
export function createRunStatus(
  { workspaces, observation, runIndexOf, log: hostLog }: StatusSources,
  display: StatusDisplay,
): RunStatus {
  /** What the display shows, as JSON; empty before the first view landed. */
  let shown = "";
  /** The failure logged last, so a failure that stays is logged once. */
  let logged = "";
  let refreshing: Promise<void> | null = null;
  /** Why the last step failed; null after one that worked. */
  let failure: string | null = null;
  let agentRefresh: ReturnType<typeof setTimeout> | undefined;

  const log = (message: string) => {
    if (message !== logged) hostLog(`Status bar: ${message}`);
    logged = message;
  };

  /** The newest run of the workspace whose coordinator terminal is open. */
  async function runningIn(
    workspace: Workspace,
    all: Workspace[],
    listTerminals: ListTerminals,
  ): Promise<Running | null> {
    const index = await runIndexOf(workspace.path);
    if (index === null) return null;
    const unfinished = index
      .slice(-LISTED_RUNS)
      .reverse()
      .filter((run) => run.finalTasks === undefined);
    if (unfinished.length === 0) return null;
    const project = projectWorkspaces(all, workspace);
    const listed = await Promise.all(
      project.map(({ id }) => listTerminals(id)),
    );
    // A cut list can omit an open coordinator (as in sessions.ts).
    const run = unfinished.find(({ coordinator }) =>
      listed.some(
        ({ terminals, truncated }) =>
          truncated || terminals.includes(coordinator),
      ),
    );
    return run === undefined ? null : { path: workspace.path, project, run };
  }

  async function runningRunOf({ project, run }: Running): Promise<RunningRun> {
    const agents = (
      await Promise.all(project.map(({ id }) => observation.agents(id)))
    ).flat();
    const worked = agents
      .sort((a, b) => b.stateStartedAt - a.stateStartedAt)
      .find(
        ({ task }) =>
          task !== null && run.items.some((id) => task.startsWith(`${id} `)),
      );
    return {
      items: run.items,
      worked: worked === undefined ? null : worked.task,
    };
  }

  async function focusedWorkspace(): Promise<Workspace | null> {
    try {
      return await workspaces.focused();
    } catch (error) {
      if (error instanceof WorkspaceNotFoundError) return null;
      throw error;
    }
  }

  async function runView(): Promise<StatusView> {
    const all = await workspaces.list();
    const focused = all.length > 1 ? await focusedWorkspace() : null;
    const relevant = focused === null ? all : projectWorkspaces(all, focused);
    const terminalLists = new Map<string, Promise<TerminalListing>>();
    const listTerminals: ListTerminals = (workspaceId) => {
      const listed =
        terminalLists.get(workspaceId) ?? observation.terminals(workspaceId);
      terminalLists.set(workspaceId, listed);
      return listed;
    };
    const running = await Promise.all(
      relevant.map((workspace) =>
        runningIn(workspace, relevant, listTerminals),
      ),
    );
    const byStart = running
      .filter((run) => run !== null)
      .sort((a, b) => a.run.started.localeCompare(b.run.started));
    const picked =
      byStart.find(({ path }) => path === focused?.path) ?? byStart[0];
    return {
      kind: "run",
      run: picked === undefined ? null : await runningRunOf(picked),
    };
  }

  async function update(): Promise<void> {
    try {
      const view: StatusView =
        failure === null
          ? await runView()
          : { kind: "failure", message: failure };
      const json = JSON.stringify(view);
      if (json === shown) return;
      await display.show(view);
      shown = json;
    } catch (error) {
      // The next refresh tries again, as after a missing approval.
      log(
        `not updated: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  function refresh(): Promise<void> {
    refreshing ??= update().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  /** A refresh that starts after the one in flight, so it shows a change made meanwhile. */
  async function refreshAgain(): Promise<void> {
    await refreshing;
    await refresh();
  }

  observation.onStateChange(() => {
    clearTimeout(agentRefresh);
    agentRefresh = setTimeout(
      () => void refreshAgain(),
      AGENT_QUIET_MS,
    ).unref();
  });

  return {
    refresh,
    showFailure(message) {
      failure = message;
      return refreshAgain();
    },
    clearFailure() {
      failure = null;
      return refreshAgain();
    },
  };
}
