import { describe, expect, it } from "vitest";
import { rememberClosedCoordinators } from "../../src/host/plugin-worker/coordinators.ts";
import type { Workspace } from "../../src/host/plugin-worker/orca.ts";
import {
  BAR_TEXT_MAX,
  barItem,
  createStatusBar,
  failedItem,
} from "../../src/host/plugin-worker/status-bar.ts";
import type { Runner, RunTask } from "../../src/logic/runner.contract/index.ts";
import { RunnerError } from "../../src/logic/runner.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";

const workspace = (id: string): Workspace => ({
  id,
  path: `/projects/${id}`,
  name: id,
  branch: "main",
});

const run = (runId: string, coordinator: string, started: string) => ({
  runId,
  items: [`${runId}/item`],
  pipeline: "default",
  worktree: true,
  coordinator,
  started,
  merged: false,
});

/**
 * A runner whose coordinators in `closed` are closed and whose runs hold the `tasks` by run id;
 * it counts how often each coordinator is asked.
 */
function runnerWith(
  closed: Set<string>,
  tasks: Record<string, RunTask[]> = {},
) {
  const asked: string[] = [];
  const runner = {
    coordinatorClosed: async (handle: string) => {
      asked.push(handle);
      return closed.has(handle);
    },
    tasksOf: async (runId: string) => tasks[runId] ?? [],
  } as unknown as Runner;
  return { asked, runnerOf: () => runner };
}

const task = (
  title: string,
  state: RunTask["state"],
  worker: string | null,
): RunTask => ({ taskId: `task ${title}`, title, state, worker });

const coordinating = (items: string[]) => ({ items, worked: null });

function updates(host: ReturnType<typeof fakeOrcaHost>) {
  return host.calls
    .filter((call) => call.method === "statusBar.update")
    .map((call) => call.params);
}

describe("barItem", () => {
  it("shows the product name while no run works", () => {
    expect(barItem(null)).toEqual({
      id: "run",
      visible: true,
      text: "oxolotl",
      icon: "activity",
      tone: "neutral",
      tooltip: "Open the oxolotl editor of the focused workspace",
    });
  });

  it("cuts a long failure to the longest tooltip the item takes", () => {
    expect(failedItem("x".repeat(300)).tooltip).toBe(`${"x".repeat(255)}…`);
  });

  it("names the ids and the coordinator while no worker holds a task", () => {
    expect(barItem(coordinating(["a/010", "b/020"]))).toMatchObject({
      text: "a/010, b/020 | coordinator",
      tooltip: "a/010, b/020 | coordinator\noxolotl: a/010, b/020",
    });
  });

  it("cuts the front of long ids to the longest text the item takes", () => {
    const item = barItem(
      coordinating([`${"release-1/030-map/".repeat(4)}060-run-start`]),
    );
    if (!item.visible) throw new Error("hidden");
    expect(item.text).toHaveLength(BAR_TEXT_MAX);
    expect(item.text).toMatch(/^….*060-run-start \| coordinator$/);
  });

  it("names the item and step of the task a worker holds", () => {
    expect(
      barItem({ items: ["a/010", "b/020"], worked: "b/020 fix-1" }),
    ).toMatchObject({
      text: "b/020 | fix-1",
      tooltip: "b/020 | fix-1\noxolotl: a/010, b/020",
    });
  });

  it("refuses a worked task that names none of the run's items", () => {
    expect(() => barItem({ items: ["a/010"], worked: "c/030 build" })).toThrow(
      /c\/030 build/,
    );
  });
});

describe("status bar", () => {
  it("skips indexed ended runs when looking for an open coordinator", async () => {
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_open", "2026-11-25T08:00:00.000Z"),
          {
            ...run("run_2", "term_ended", "2026-11-25T09:00:00.000Z"),
            finalTasks: [task("run_2/item build", "failed", null)],
          },
        ],
      },
    });
    const { asked, runnerOf } = runnerWith(new Set(["term_ended"]));

    await createStatusBar(host.orca, runnerOf).refresh();

    expect(asked).toEqual(["term_open"]);
    expect(updates(host)).toEqual([barItem(coordinating(["run_1/item"]))]);
  });

  it("shows the step a worker works, and the coordinator between steps", async () => {
    const tasks: Record<string, RunTask[]> = {
      run_1: [
        task("run_1/item build", "completed", null),
        task("run_1/item verify", "open", "term_verifier"),
      ],
    };
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_1", "2026-11-25T08:00:00.000Z"),
        ],
      },
    });
    const bar = createStatusBar(
      host.orca,
      runnerWith(new Set(), tasks).runnerOf,
    );

    await bar.refresh();
    tasks.run_1 = [
      task("run_1/item build", "completed", null),
      task("run_1/item verify", "completed", null),
    ];
    await bar.refresh();

    expect(updates(host)).toEqual([
      barItem({ items: ["run_1/item"], worked: "run_1/item verify" }),
      barItem(coordinating(["run_1/item"])),
    ]);
  });

  it("shows the newest run with an open coordinator and hides once it closed, asking a closed one once", async () => {
    const closed = new Set<string>(["term_old"]);
    const { asked, runnerOf } = runnerWith(closed);
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_old", "2026-11-25T08:00:00.000Z"),
          run("run_2", "term_new", "2026-11-25T09:00:00.000Z"),
        ],
      },
    });
    const bar = createStatusBar(
      host.orca,
      rememberClosedCoordinators(runnerOf),
    );

    await bar.refresh();
    await bar.refresh();
    expect(updates(host)).toEqual([barItem(coordinating(["run_2/item"]))]);

    closed.add("term_new");
    await bar.refresh();
    await bar.refresh();
    expect(updates(host).at(-1)).toEqual(barItem(null));
    expect(asked.filter((handle) => handle === "term_old")).toHaveLength(1);
    expect(asked.filter((handle) => handle === "term_new")).toHaveLength(3);
  });

  it("prefers the focused workspace's run, else the one started first", async () => {
    const storage = {
      "runs:/projects/a": [run("run_a", "term_a", "2026-11-25T09:00:00.000Z")],
      "runs:/projects/b": [run("run_b", "term_b", "2026-11-25T08:00:00.000Z")],
    };
    const workspaces = [workspace("a"), workspace("b")];
    const shownWith = async (workspaceId: string | null) => {
      const host = fakeOrcaHost({
        workspaces,
        storage,
        focused:
          workspaceId === null
            ? null
            : { workspaceId, branch: "main", displayName: workspaceId },
      });
      await createStatusBar(
        host.orca,
        runnerWith(new Set()).runnerOf,
      ).refresh();
      return updates(host);
    };

    expect(await shownWith("a")).toEqual([
      barItem(coordinating(["run_a/item"])),
    ]);
    expect(await shownWith(null)).toEqual([
      barItem(coordinating(["run_b/item"])),
    ]);
  });

  it("shows a failure instead of the run until it is cleared", async () => {
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_1", "2026-11-25T08:00:00.000Z"),
        ],
      },
    });
    const bar = createStatusBar(host.orca, runnerWith(new Set()).runnerOf);

    await bar.showFailure("No workspace is focused.");
    await bar.clearFailure();

    expect(updates(host)).toEqual([
      failedItem("No workspace is focused."),
      barItem(coordinating(["run_1/item"])),
    ]);
  });

  it("logs a failing runner once and goes on", async () => {
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_1", "2026-11-25T08:00:00.000Z"),
        ],
      },
    });
    const failing = {
      coordinatorClosed: async () => {
        throw new RunnerError("down", "the runner is down");
      },
    } as unknown as Runner;
    const bar = createStatusBar(host.orca, () => failing);

    await bar.refresh();
    await bar.refresh();

    expect(host.logs).toEqual([
      "Status bar: run_1 in /projects/a: the runner is down",
    ]);
    expect(updates(host)).toEqual([barItem(null)]);
  });
});
