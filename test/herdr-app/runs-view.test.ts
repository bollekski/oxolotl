import { describe, expect, it } from "vitest";
import {
  needsStatus,
  retainedStatuses,
} from "../../src/host/plugin-ui/native/runs.ts";
import type {
  IndexedRun,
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
