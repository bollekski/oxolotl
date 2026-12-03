// The status bar item: the run that works now and its step, the task a worker holds, or its
// coordinator while no worker holds one. While no run the worker started has an open coordinator
// terminal it shows the product name. A click opens the editor (open-command.ts); when that
// fails, the item shows why until the next click.
import { name } from "../../cross-cutting/product.model/index.ts";
import { RunnerError } from "../../logic/runner.contract/index.ts";
import {
  type IndexedRun,
  LISTED_RUNS,
} from "../plugin-worker.contract/index.ts";
import type { OrcaWorker, StatusBarItem, Workspace } from "./orca.ts";
import { readRunIndex } from "./run.ts";
import type { RunnerOf } from "./run-now.ts";
import { focusedWorkspace, WorkspaceNotFoundError } from "./workspace.ts";

/** The id of the item in the plugin's manifest. */
const STATUS_BAR_ID = "run";

/** The longest `text` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
export const BAR_TEXT_MAX = 64;

/** The longest `tooltip` `statusBar.update` takes (docs/orca-facts.md, "Status bar"). */
const BAR_TOOLTIP_MAX = 256;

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
  /** Asks the runner and changes the item when what it shows changed. Never rejects. */
  refresh(): Promise<void>;
  /** Shows that opening the editor failed, with `message`, until `clearFailure`. Never rejects. */
  showFailure(message: string): Promise<void>;
  /** Shows the run again, or the product name. Never rejects. */
  clearFailure(): Promise<void>;
};

type Running = { path: string; run: IndexedRun };

/**
 * The item over the runs of every workspace: the running one of the focused workspace, else the
 * one started first.
 */
export function createStatusBar(
  orca: OrcaWorker,
  runnerOf: RunnerOf,
): StatusBar {
  /** What the item shows, as JSON; empty before the first update landed. */
  let shown = "";
  /** The failure logged last, so a failure that stays is logged once. */
  let logged = "";
  let refreshing: Promise<void> | null = null;
  /** Why the last click opened no editor; null after a click that did. */
  let failure: string | null = null;

  const log = (message: string) => {
    if (message !== logged) orca.log(`Status bar: ${message}`);
    logged = message;
  };

  /** The newest run of the workspace whose coordinator terminal is open. */
  async function runningIn({ path }: Workspace): Promise<Running | null> {
    const index = await readRunIndex(orca.storage, path);
    if (index === null) return null;
    for (const run of index.slice(-LISTED_RUNS).reverse()) {
      if (run.finalTasks !== undefined) continue;
      try {
        if (!(await runnerOf(path).coordinatorClosed(run.coordinator)))
          return { path, run };
      } catch (error) {
        if (!(error instanceof RunnerError)) throw error;
        log(`${run.runId} in ${path}: ${error.message}`);
      }
    }
    return null;
  }

  async function barRunOf({ path, run }: Running): Promise<BarRun> {
    const tasks = await runnerOf(path).tasksOf(run.runId);
    const worked = tasks.find(
      (task) => task.state === "open" && task.worker !== null,
    );
    return { items: run.items, worked: worked?.title ?? null };
  }

  async function pick(running: Running[]): Promise<Running | undefined> {
    const [first, ...others] = running.sort((a, b) =>
      a.run.started.localeCompare(b.run.started),
    );
    if (others.length === 0) return first;
    try {
      const { path } = await focusedWorkspace(orca.host);
      return running.find((candidate) => candidate.path === path) ?? first;
    } catch (error) {
      // Without a focused workspace the run started first shows.
      if (error instanceof WorkspaceNotFoundError) return first;
      throw error;
    }
  }

  async function runItem(): Promise<StatusBarItem> {
    const { workspaces } = await orca.host.call("workspace.list", {});
    const running = await Promise.all(workspaces.map(runningIn));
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
