import { execFile } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import type { ListedAgent } from "../../src/host/plugin-worker/orca.ts";
import {
  BAR_TEXT_MAX,
  barItem,
  failedItem,
} from "../../src/host/plugin-worker/status-bar.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import { createOrcaSessionObservation } from "../../src/logic/runner.orca/index.ts";
import {
  type FakeOrcaHostOptions,
  fakeOrcaHost,
} from "../fake-orca-host/index.ts";
import { createStatusBar, runIndexOf } from "./run-index.ts";

vi.mock("node:child_process", { spy: true });

const workspace = (id: string, projectId?: string): Workspace => ({
  id,
  path: `/projects/${id}`,
  name: id,
  branch: "main",
  projectId,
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

const agent = (title: string, stateStartedAt: number): ListedAgent => ({
  terminalId: `term_${stateStartedAt}`,
  title: "Worker",
  agent: "codex",
  state: "working",
  stateStartedAt,
  task: { title },
});

function hostWithRun(options: FakeOrcaHostOptions = {}) {
  return fakeOrcaHost({
    workspaces: [workspace("a")],
    openTerminals: { a: { ids: ["term_1"] } },
    agents: { a: [] },
    storage: {
      "runs:/projects/a": [run("run_1", "term_1", "2026-11-25T08:00:00.000Z")],
    },
    ...options,
  });
}

const coordinating = (items: string[]) => ({ items, worked: null });

function updates(host: ReturnType<typeof fakeOrcaHost>) {
  return host.calls
    .filter((call) => call.method === "statusBar.update")
    .map((call) => call.params);
}

describe("Orca as the host of the views (story portable-views/080)", () => {
  it("reports both optional capabilities, so every jump to a terminal and the status bar stay", async () => {
    const host = hostWithRun();
    activate(host.orca);

    expect(await host.request("host.capabilities", {})).toEqual({
      navigation: true,
      status: true,
    });
  });
});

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
  it("skips an indexed ended run with an open task even when its coordinator terminal is listed", async () => {
    const host = fakeOrcaHost({
      workspaces: [workspace("a")],
      openTerminals: { a: { ids: ["term_open", "term_ended"] } },
      agents: { a: [] },
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_open", "2026-11-25T08:00:00.000Z"),
          {
            ...run("run_2", "term_ended", "2026-11-25T09:00:00.000Z"),
            finalTasks: [
              {
                taskId: "task_2",
                title: "run_2/item build",
                state: "open",
                worker: null,
              },
            ],
          },
        ],
      },
    });

    await createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    ).refresh();

    expect(updates(host)).toEqual([barItem(coordinating(["run_1/item"]))]);
  });

  it("shows the newest matching task in the project, or the coordinator between steps", async () => {
    const agents = {
      a: [agent("run_1/item verify", 1), agent("run_1/items build", 3)],
      b: [agent("run_1/item fix-1", 2)],
      c: [agent("run_1/item build", 4)],
    };
    const host = fakeOrcaHost({
      workspaces: [
        workspace("a", "project"),
        workspace("b", "project"),
        workspace("c"),
      ],
      openTerminals: { a: { ids: ["term_1"] }, b: { ids: [] } },
      agents,
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_1", "2026-11-25T08:00:00.000Z"),
        ],
      },
    });
    const bar = createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    );

    await bar.refresh();
    agents.a = [agent("run_1/items build", 3)];
    agents.b = [];
    await bar.refresh();

    expect(updates(host)).toEqual([
      barItem({ items: ["run_1/item"], worked: "run_1/item fix-1" }),
      barItem(coordinating(["run_1/item"])),
    ]);
  });

  it("shows the newest run with an open coordinator and changes when it closes", async () => {
    const openTerminals = {
      a: { ids: ["term_old"] },
      b: { ids: ["term_new"] },
      c: { ids: ["term_new"], truncated: true },
    };
    const host = fakeOrcaHost({
      workspaces: [
        workspace("a", "project"),
        workspace("b", "project"),
        workspace("c"),
      ],
      openTerminals,
      agents: { a: [], b: [] },
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_old", "2026-11-25T08:00:00.000Z"),
          run("run_2", "term_new", "2026-11-25T09:00:00.000Z"),
        ],
      },
    });
    const bar = createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    );

    await bar.refresh();
    await bar.refresh();
    openTerminals.b.ids = [];
    await bar.refresh();
    openTerminals.a.ids = [];
    await bar.refresh();

    expect(updates(host)).toEqual([
      barItem(coordinating(["run_2/item"])),
      barItem(coordinating(["run_1/item"])),
      barItem(null),
    ]);
  });

  it("keeps a run visible when a project workspace has a cut terminal list", async () => {
    const host = fakeOrcaHost({
      workspaces: [workspace("a", "project"), workspace("b", "project")],
      openTerminals: { a: { ids: [] }, b: { ids: [], truncated: true } },
      agents: { a: [], b: [] },
      storage: {
        "runs:/projects/a": [
          run("run_1", "term_1", "2026-11-25T08:00:00.000Z"),
        ],
      },
    });

    await createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    ).refresh();

    expect(updates(host)).toEqual([barItem(coordinating(["run_1/item"]))]);
  });

  it("shows a run from the focused project, or the oldest run without a focused workspace", async () => {
    const storage = {
      "runs:/projects/a": [run("run_a", "term_a", "2026-11-25T09:00:00.000Z")],
      "runs:/projects/b": [run("run_b", "term_b", "2026-11-25T08:00:00.000Z")],
    };
    const workspaces = [
      workspace("a", "project-a"),
      workspace("a-worktree", "project-a"),
      workspace("b"),
    ];
    const shownWith = async (workspaceId: string | null) => {
      const host = fakeOrcaHost({
        workspaces,
        storage,
        openTerminals: {
          a: { ids: ["term_a"] },
          "a-worktree": { ids: [] },
          b: { ids: ["term_b"] },
        },
        agents: { a: [], "a-worktree": [], b: [] },
        focused:
          workspaceId === null
            ? null
            : { workspaceId, branch: "main", displayName: workspaceId },
      });
      await createStatusBar(
        host.worker,
        createOrcaSessionObservation(host.orca),
        runIndexOf(host),
      ).refresh();
      return updates(host);
    };

    expect(await shownWith("a")).toEqual([
      barItem(coordinating(["run_a/item"])),
    ]);
    expect(await shownWith("a-worktree")).toEqual([
      barItem(coordinating(["run_a/item"])),
    ]);
    expect(await shownWith(null)).toEqual([
      barItem(coordinating(["run_b/item"])),
    ]);
  });

  it("replaces another project's running status after switching to a new project", async () => {
    const host = hostWithRun({
      workspaces: [workspace("a"), workspace("new")],
      focused: { workspaceId: "a", branch: "main", displayName: "a" },
    });
    const bar = createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    );

    await bar.refresh();
    host.focus({ workspaceId: "new", branch: "main", displayName: "new" });
    await bar.refresh();

    expect(updates(host)).toEqual([
      barItem(coordinating(["run_1/item"])),
      barItem(null),
    ]);
  });

  it("shows a failure instead of the run until it is cleared", async () => {
    const host = hostWithRun();
    const bar = createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    );

    await bar.showFailure("No workspace is focused.");
    await bar.clearFailure();

    expect(updates(host)).toEqual([
      failedItem("No workspace is focused."),
      barItem(coordinating(["run_1/item"])),
    ]);
  });

  it("logs the host refusal once and retries on refresh", async () => {
    const refusals: NonNullable<FakeOrcaHostOptions["refusals"]> = {
      "terminal.list": {
        code: "consent_required",
        message: "Approval required",
      },
    };
    const host = hostWithRun({ refusals });
    const bar = createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    );

    await bar.refresh();
    await bar.refresh();

    expect(host.logs).toEqual(["Status bar: not updated: Approval required"]);
    expect(updates(host)).toEqual([]);
    delete refusals["terminal.list"];
    await bar.refresh();
    expect(updates(host)).toEqual([barItem(coordinating(["run_1/item"]))]);
  });

  it("refreshes without an Orca CLI process even with a running run", async () => {
    const host = hostWithRun();
    vi.mocked(execFile).mockClear();

    await createStatusBar(
      host.worker,
      createOrcaSessionObservation(host.orca),
      runIndexOf(host),
    ).refresh();

    expect(updates(host)).toEqual([barItem(coordinating(["run_1/item"]))]);
    expect(execFile).not.toHaveBeenCalled();
  });

  it("refreshes once for an agent event burst before the next poll", async () => {
    const agents = { a: [agent("run_1/item build", 1)] };
    const host = hostWithRun({ agents });

    vi.useFakeTimers();
    try {
      activate(host.orca);
      await vi.advanceTimersByTimeAsync(0);
      agents.a = [agent("run_1/item verify", 2)];
      await host.emit("agent.status.changed", { state: "done" });
      await vi.advanceTimersByTimeAsync(50);
      await host.emit("agent.status.changed", { state: "working" });
      await vi.advanceTimersByTimeAsync(50);
      expect(updates(host)).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(100);

      expect(updates(host)).toEqual([
        barItem({ items: ["run_1/item"], worked: "run_1/item build" }),
        barItem({ items: ["run_1/item"], worked: "run_1/item verify" }),
      ]);
      expect(
        host.calls.filter(({ method }) => method === "agents.list"),
      ).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("notices a closed coordinator without an agent event on the next poll", async () => {
    const openTerminals = { a: { ids: ["term_1"] } };
    const host = hostWithRun({ openTerminals });

    vi.useFakeTimers();
    try {
      activate(host.orca);
      await vi.advanceTimersByTimeAsync(0);
      openTerminals.a.ids = [];
      await vi.advanceTimersByTimeAsync(5_000);

      expect(updates(host)).toEqual([
        barItem(coordinating(["run_1/item"])),
        barItem(null),
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});
