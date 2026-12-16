import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  mergeNote,
  once,
  pageView,
  runGroups,
  runState,
  runTitle,
  selection,
} from "../../src/host/plugin-ui/runs/model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type {
  IndexedRun,
  RunNow,
} from "../../src/host/ui-facade.contract/index.ts";
import type { RunTask } from "../../src/logic/runner.contract/index.ts";

const en = textsFor("en", orca);

const task = (
  title: string,
  state: RunTask["state"],
  worker: string | null = null,
): RunTask => ({ taskId: title, title, state, worker });

const known = (tasks: RunTask[], coordinatorClosed: boolean): RunNow => ({
  kind: "known",
  tasks,
  coordinatorClosed,
});

const done = [task("a/010 build", "completed")];
const open = [task("a/010 build", "open")];

type ListedRun = IndexedRun & { now: RunNow };

const run = (now: RunNow, over: Partial<ListedRun> = {}): ListedRun => ({
  runId: "run_1",
  items: ["a/010"],
  pipeline: "default",
  worktree: true,
  coordinator: "term_1",
  started: "2026-11-25T09:00:00.000Z",
  merged: false,
  now,
  ...over,
});

const titles = { a: "Feature A", "a/010": "Login", "a/020": "Logout" };

function viewOf(...runs: ListedRun[]) {
  return pageView(
    { kind: "runs", runs, titles, titlesError: null },
    en,
    new Map(runs.map(({ runId, now }) => [runId, now])),
  );
}

function rowsOf(...runs: ListedRun[]) {
  const view = viewOf(...runs);
  if (view.kind !== "runs") throw new Error(view.kind);
  return view.rows.map((row) => {
    if (row.kind !== "ready") throw new Error(row.kind);
    return row;
  });
}

describe("runState", () => {
  it.each([
    ["running", "an open coordinator", known(open, false)],
    ["running", "every task done, coordinator open", known(done, false)],
    ["finished", "every task done, coordinator closed", known(done, true)],
    ["stopped", "an open task, coordinator closed", known(open, true)],
    [
      "stopped",
      "a failed task, coordinator closed",
      known([task("a/010 build", "failed")], true),
    ],
    ["stopped", "no task, coordinator closed", known([], true)],
    ["unknown", "a run the runner no longer knows", { kind: "unknown" }],
    ["unreadable", "no answer", { kind: "unreadable", cause: "down" }],
  ] satisfies [string, string, RunNow][])("is %s for %s", (state, _, now) => {
    expect(runState(now).state).toBe(state);
  });
});

describe("runTitle", () => {
  it("names one item by its title, an unknown one by its id", () => {
    expect(runTitle(["a/010"], titles, en)).toBe("Login");
    expect(runTitle(["x"], titles, en)).toBe("x");
  });

  it("names several items after their shared ancestor", () => {
    expect(runTitle(["a/010", "a/020"], titles, en)).toBe(
      "Feature A · 2 work items",
    );
  });

  it("names items without a shared ancestor by the first and how many more", () => {
    expect(runTitle(["a/010", "todos/x"], titles, en)).toBe("Login + 1 more");
  });
});

describe("the groups of the list", () => {
  it("holds above only runs known to run, each group in the order of the list", () => {
    const view = pageView(
      {
        kind: "runs",
        runs: [
          run(known(done, true), { runId: "finished" }),
          run(known(open, false), { runId: "newer" }),
          run({ kind: "unknown" }, { runId: "unknown" }),
          run(known(open, true), { runId: "stopped" }),
          run({ kind: "unreadable", cause: "down" }, { runId: "unreadable" }),
          run(known(done, false), { runId: "merged", merged: true }),
          run(known(done, false), { runId: "older" }),
          run(known(open, false), { runId: "reading" }),
        ],
        titles,
        titlesError: null,
      },
      en,
      new Map<string, RunNow>([
        ["finished", known(done, true)],
        ["newer", known(open, false)],
        ["unknown", { kind: "unknown" }],
        ["stopped", known(open, true)],
        ["unreadable", { kind: "unreadable", cause: "down" }],
        ["merged", known(done, false)],
        ["older", known(done, false)],
      ]),
    );
    if (view.kind !== "runs") throw new Error(view.kind);
    const { running, finished, reading } = runGroups(view.rows);
    expect(running.map(({ runId }) => runId)).toEqual(["newer", "older"]);
    expect(finished.map(({ runId, state }) => [runId, state])).toEqual([
      ["finished", "finished"],
      ["unknown", "unknown"],
      ["stopped", "stopped"],
      ["unreadable", "Orca unreadable"],
      ["merged", "merged"],
      ["reading", "Reading run status …"],
    ]);
    expect(reading).toBe(true);
  });

  it.each([
    [
      "the task a worker has",
      [
        task("a/010 build", "completed"),
        task("a/010 verify", "open"),
        task("a/010 fix-1", "open", "term_f"),
      ],
      "a/010 · fix-1",
      1,
    ],
    [
      "the next one while no worker has a task",
      [task("a/010 build", "completed"), task("a/010 verify", "open")],
      "a/010 · verify",
      1,
    ],
    ["none once every task is done", done, null, 1],
  ])("names as current task %s", (_, tasks, current, count) => {
    const [row] = rowsOf(run(known(tasks, false)));
    expect(row?.progress).toMatchObject({ current, done: count });
  });
});

describe("a run's tasks", () => {
  it("lists each with its item and step, the item's title and the runner's state", () => {
    const [row] = rowsOf(
      run(
        known(
          [
            task("a/010 build", "completed"),
            task("a/010 verify", "open", "term_v"),
            task("a/020 build", "open"),
            task("a/020 fix-1", "failed"),
          ],
          false,
        ),
        { items: ["a/010", "a/020"] },
      ),
    );
    expect(
      row?.detail.tasks.map(({ label, title, state }) => [label, title, state]),
    ).toEqual([
      ["a/010 · build", "Login", "done"],
      ["a/010 · verify", "Login", "running"],
      ["a/020 · build", "Logout", "waiting"],
      ["a/020 · fix-1", "Logout", "failed"],
    ]);
    expect(row?.detail.facts[0]?.value).toBe("1 of 4");
  });
});

describe("Merge", () => {
  const mergeOf = (listed: ListedRun) => rowsOf(listed)[0]?.detail.merge;

  it("is offered on a finished run in a worktree", () => {
    expect(mergeOf(run(known(done, true)))).toBe("offered");
  });

  it("asks to close the coordinator's terminal first", () => {
    expect(mergeOf(run(known(done, false)))).toBe("close-terminal");
  });

  it.each([
    ["a stopped run", run(known(open, true))],
    ["a run in the checkout", run(known(done, true), { worktree: false })],
    ["a merged run", run(known(done, true), { merged: true })],
    ["an unknown run", run({ kind: "unknown" })],
  ])("is not offered on %s", (_, listed) => {
    expect(mergeOf(listed)).toBeNull();
  });

  it("shows a refusal word for word and a conflict with its files", () => {
    expect(mergeNote({ kind: "refused", cause: "No record." }, en)).toEqual({
      failed: true,
      title: "Merge failed",
      message: "No record.",
    });
    const conflict = mergeNote(
      { kind: "conflict", branch: "run/x", base: "main", files: ["a.ts"] },
      en,
    );
    expect(conflict.title).toBe("run/x conflicts with main");
    expect(conflict.message).toMatch(/^a\.ts\nNothing changed\./);
  });
});

describe("the page", () => {
  it("is empty without a run, and shows a broken index", () => {
    expect(viewOf()).toEqual({ kind: "empty" });
    expect(pageView({ kind: "error", cause: "broken" }, en, new Map())).toEqual(
      {
        kind: "error",
        message: "broken",
      },
    );
  });

  it("keeps the selection while its run is listed, else takes the newest", () => {
    const view = viewOf(
      run(known(done, true), { runId: "run_2" }),
      run(known(done, true)),
    );
    expect(selection(view, "run_1")).toBe("run_1");
    expect(selection(view, "gone")).toBe("run_2");
    expect(selection(view, null)).toBe("run_2");
  });
});

describe("once", () => {
  it("refuses a second click while the request is out and frees the key after it", async () => {
    const pending = new Set<string>();
    let release = () => {};
    const sent = once(
      pending,
      "merge",
      () => {},
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    expect(
      await once(
        pending,
        "merge",
        () => {},
        async () => {},
      ),
    ).toBe(false);
    release();
    expect(await sent).toBe(true);
    expect(pending.size).toBe(0);
  });
});
