// The status bar item: the run that works now and its step, the task a worker holds, or its
// coordinator while no worker holds one. While no run the worker started has an open coordinator
// terminal it shows the product name. A click opens the editor (open-command.ts); when that
// fails, the item shows why until the next click.
import { name } from "../../cross-cutting/product.model/index.ts";
import type {
  SessionObservation,
  TerminalListing,
} from "../../logic/session-observation.contract/index.ts";
import { type IndexedRun, LISTED_RUNS } from "../ui-facade.contract/index.ts";
import {
  projectWorkspaces,
  type Workspace,
  WorkspaceNotFoundError,
} from "../workspaces.contract/index.ts";
import type { OrcaWorker, StatusBarItem } from "./orca.ts";

/** The id of the item in the plugin's manifest. */
const STATUS_BAR_ID = "run";

/** The longest `text` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
export const BAR_TEXT_MAX = 64;

/** The longest `tooltip` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
const BAR_TOOLTIP_MAX = 256;

/**
 * How long a burst of agents' state changes stays quiet before the item reads the host again: one
 * step of a run moves several agents at once, such as a worker that ends and the coordinator it
 * wakes.
 */
const AGENT_QUIET_MS = 100;

const SEPARATOR = " | ";
const CUT = "…";

/** The running run: its items, and the title of the task a worker holds, null while none does. */
type BarRun = { items: string[]; worked: string | null };

/** What the item shows for the running run, null while none runs. */
export function barItem(run: BarRun | null): StatusBarItem {
  if (run === null)
    return {
      id: STATUS_BAR_ID,
      visible: true,
      text: name,
      icon: "activity",
      tone: "neutral",
      tooltip: `Open the ${name} editor of the focused workspace`,
    };
  const ids = run.items.join(", ");
  const { who, what } = stepOf(run);
  return {
    id: STATUS_BAR_ID,
    visible: true,
    text: fitted(who, what),
    icon: "activity",
    tone: "accent",
    tooltip: `${who}${SEPARATOR}${what}\n${name}: ${ids}`,
  };
}

/** What the item shows after a click failed to open the editor: `message` names cause and next step. */
export function failedItem(message: string): StatusBarItem {
  return {
    id: STATUS_BAR_ID,
    visible: true,
    text: `${name}: editor not opened`,
    icon: "warning",
    tone: "danger",
    tooltip:
      message.length <= BAR_TOOLTIP_MAX
        ? message
        : message.slice(0, BAR_TOOLTIP_MAX - CUT.length) + CUT,
  };
}

/**
 * Who works the run now: the item and step of the worked task, whose title is `<item> <step>`,
 * else the run's ids and its coordinator.
 */
function stepOf({ items, worked }: BarRun): { who: string; what: string } {
  if (worked === null) return { who: items.join(", "), what: "coordinator" };
  const item = items.find((id) => worked.startsWith(`${id} `));
  if (item === undefined)
    throw new Error(
      `the task "${worked}" names none of the run's items ${items.join(", ")}; its title does not start with an item's id, as the pipeline's plan writes it`,
    );
  return { who: item, what: worked.slice(item.length + 1) };
}

/**
 * Who and what within `BAR_TEXT_MAX`. Who loses its front first: the end of an id names the
 * item, its front the feature.
 */
function fitted(who: string, what: string): string {
  const tail = SEPARATOR + what;
  const room = BAR_TEXT_MAX - tail.length;
  return (
    (who.length <= room ? who : CUT + who.slice(who.length - room + 1)) + tail
  );
}

export type StatusBar = {
  /** Reads the host and changes the item when what it shows changed. Never rejects. */
  refresh(): Promise<void>;
  /** Shows that opening the editor failed, with `message`, until `clearFailure`. Never rejects. */
  showFailure(message: string): Promise<void>;
  /** Shows the run again, or the product name. Never rejects. */
  clearFailure(): Promise<void>;
};

type Running = { path: string; project: Workspace[]; run: IndexedRun };
type ListTerminals = (workspaceId: string) => Promise<TerminalListing>;

/** The runs started in the project in `projectDir`, oldest first; null when the index is unreadable. */
export type RunIndexOf = (projectDir: string) => Promise<IndexedRun[] | null>;

/**
 * The item over the runs of every workspace: the running one of the focused workspace, else the
 * one started first.
 */
export function createStatusBar(
  orca: OrcaWorker,
  observation: Pick<
    SessionObservation,
    "agents" | "terminals" | "onStateChange"
  >,
  runIndexOf: RunIndexOf,
): StatusBar {
  /** What the item shows, as JSON; empty before the first update landed. */
  let shown = "";
  /** The failure logged last, so a failure that stays is logged once. */
  let logged = "";
  let refreshing: Promise<void> | null = null;
  /** Why the last click opened no editor; null after a click that did. */
  let failure: string | null = null;
  let agentRefresh: ReturnType<typeof setTimeout> | undefined;

  const log = (message: string) => {
    if (message !== logged) orca.log(`Status bar: ${message}`);
    logged = message;
  };

  /** The newest run of the workspace whose coordinator terminal is open. */
  async function runningIn(
    workspace: Workspace,
    workspaces: Workspace[],
    listTerminals: ListTerminals,
  ): Promise<Running | null> {
    const index = await runIndexOf(workspace.path);
    if (index === null) return null;
    const unfinished = index
      .slice(-LISTED_RUNS)
      .reverse()
      .filter((run) => run.finalTasks === undefined);
    if (unfinished.length === 0) return null;
    const project = projectWorkspaces(workspaces, workspace);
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

  async function barRunOf({ project, run }: Running): Promise<BarRun> {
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

  async function pick(running: Running[]): Promise<Running | undefined> {
    const [first, ...others] = running.sort((a, b) =>
      a.run.started.localeCompare(b.run.started),
    );
    if (others.length === 0) return first;
    try {
      const { path } = await orca.workspaces.focused();
      return running.find((candidate) => candidate.path === path) ?? first;
    } catch (error) {
      // Without a focused workspace the run started first shows.
      if (error instanceof WorkspaceNotFoundError) return first;
      throw error;
    }
  }

  async function runItem(): Promise<StatusBarItem> {
    const workspaces = await orca.workspaces.list();
    const terminalLists = new Map<string, Promise<TerminalListing>>();
    const listTerminals: ListTerminals = (workspaceId) => {
      const listed =
        terminalLists.get(workspaceId) ?? observation.terminals(workspaceId);
      terminalLists.set(workspaceId, listed);
      return listed;
    };
    const running = await Promise.all(
      workspaces.map((workspace) =>
        runningIn(workspace, workspaces, listTerminals),
      ),
    );
    const picked = await pick(running.filter((run) => run !== null));
    return barItem(picked === undefined ? null : await barRunOf(picked));
  }

  async function update(): Promise<void> {
    try {
      const item = failure === null ? await runItem() : failedItem(failure);
      const json = JSON.stringify(item);
      if (json === shown) return;
      await orca.host.call("statusBar.update", item);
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
