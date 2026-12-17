import { describe, expect, it, vi } from "vitest";
import { revealAfter } from "../../src/host/herdr-app/mod/views/scroll-keys.js";
import {
  compositionView,
  needsStatus,
  OpenRun,
  prefill,
  retainedStatuses,
} from "../../src/host/plugin-ui/native/runs.ts";
import { texts } from "../../src/host/plugin-ui/native/texts.ts";
import type {
  IndexedRun,
  OfferedItem,
  RunNow,
  RunsList,
} from "../../src/host/ui-facade.contract/index.ts";

function listed(coordinator: string): Extract<RunsList, { kind: "runs" }> {
  const run: IndexedRun = {
    runId: "run_1",
    items: ["010-ready"],
    pipeline: "default",
    worktree: false,
    started: "2026-12-08T12:00:00Z",
    coordinator,
    merged: false,
  };
  return { kind: "runs", runs: [run], titles: {}, titlesError: null };
}

describe("native Runs polling", () => {
  const closed: RunNow = { kind: "known", coordinatorClosed: true, tasks: [] };

  it("discards a final status when the indexed coordinator changes", () => {
    const previous = listed("t1");
    const statuses = new Map([["run_1", closed]]);
    expect(
      retainedStatuses(previous, statuses, listed("t1")).get("run_1"),
    ).toEqual({ kind: "known", coordinatorClosed: true, tasks: [] });
    expect(retainedStatuses(previous, statuses, listed("t2")).size).toBe(0);
  });

  it.each([
    ["no answer yet", undefined, true],
    ["runner unavailable", { kind: "unreadable", cause: "offline" }, true],
    ["runner forgot the run", { kind: "unknown" }, true],
    ["coordinator open", { ...closed, coordinatorClosed: false }, true],
    ["coordinator closed", closed, false],
  ] satisfies [string, RunNow | undefined, boolean][])(
    "refreshes when %s according to whether the coordinator may change",
    (_description, status, expected) => {
      expect(needsStatus(status)).toBe(expected);
    },
  );
});

describe("the open run", () => {
  const points = (text: string) => ({
    kind: "points",
    points: [{ kind: "choice", item: "a", step: "build", text, reason: "r" }],
  });

  it("keeps the points of the last request when an earlier one answers later", async () => {
    const early = Promise.withResolvers<unknown>();
    const request = vi
      .fn()
      .mockReturnValueOnce(early.promise)
      .mockResolvedValueOnce(points("new"));
    const open = new OpenRun({ request }, "run_1", texts.en);
    expect(open.points).toBeNull();
    const first = open.readPoints();
    await open.readPoints();
    early.resolve(points("old"));
    await first;
    expect(request).toHaveBeenCalledWith("runs.points", {
      project: null,
      runId: "run_1",
    });
    expect(open.points).toEqual(points("new"));
  });

  it("asks for hook actions one at a time and shows why a read failed", async () => {
    const request = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({
        kind: "no-workspace",
        problem: { problem: "not-listed", path: "/shop" },
      });
    const open = new OpenRun({ request }, "run_1", texts.en);
    const first = open.readActions();
    await open.readActions();
    await first;
    expect(request.mock.calls).toEqual([
      ["runs.actions", { project: null, runId: "run_1" }],
    ]);
    expect(open.hookActions).toEqual({ kind: "error", cause: "offline" });
    await open.readActions();
    expect(open.hookActions).toEqual({
      kind: "error",
      cause: expect.stringContaining("/shop"),
    });
  });
});

describe("scrolling the open run by keyboard", () => {
  const middle = { offset: 100, viewport: 400, content: 1000 };

  it.each([
    ["down", middle, 548],
    ["up", middle, 52],
    ["pagedown", middle, 900],
    ["pageup", middle, 0],
    ["home", middle, 0],
    ["end", middle, 1000],
    ["down", { ...middle, offset: 590 }, 1000],
    ["x", middle, null],
  ])("%s from %j reveals %s", (key, area, place) => {
    expect(revealAfter(key, area)).toBe(place);
  });
});

describe("native Compose run", () => {
  const items: OfferedItem[] = [
    {
      id: "cart",
      type: "story",
      title: "Cart",
      parent: null,
      blocked: false,
      due: null,
    },
  ];
  const { compose } = prefill(null, items, ["default"], true);
  const steps = [
    {
      id: "build",
      kind: "build",
      first: true,
      agent: "codex",
      model: null,
      effort: null,
    },
  ] as const;
  const input = {
    items,
    compose: { ...compose, ids: ["cart"] },
    dropped: [],
    steps: [...steps],
    fix: null,
    offers: [],
    query: "",
    checks: {
      kind: "checks" as const,
      pipeline: { kind: "ok" as const, steps: [...steps], fix: null },
      items: [{ id: "cart", obstacle: null }],
    },
  };
  const preview = {
    kind: "preview" as const,
    runs: [
      {
        items: ["cart"],
        place: { kind: "worktree" as const, branch: "run/cart" },
      },
    ],
  };

  it.each([
    [null, false],
    [{ kind: "error" as const, cause: "No branch" }, false],
    [preview, true],
  ] as const)(
    "after a passed check, preview %j permits a start: %s",
    (answer, allowed) => {
      expect(compositionView(input, answer, texts.en).canStart).toBe(allowed);
    },
  );

  it("keeps a visible preview locked while the checks are pending", () => {
    const view = compositionView({ ...input, checks: null }, preview, texts.en);
    expect([view.starts.kind, view.canStart]).toEqual(["runs", false]);
  });
});
