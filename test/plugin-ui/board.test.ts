import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  type BoardInput,
  columns,
  type Item,
  laneOf,
  phase,
} from "../../src/host/plugin-ui/board/model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type {
  BoardRun,
  RunNow,
} from "../../src/host/ui-facade.contract/index.ts";

const t = textsFor("en", orca).board;
const story: Item = {
  id: "s",
  title: "Share",
  type: "story",
  parent: "f",
  blocked: [],
  disposition: null,
  delivery: "open",
  delivered: false,
  awaitsReview: false,
  done: null,
};
const task = {
  taskId: "a",
  title: "s build",
  worker: null,
  state: "completed",
} as const;
const ended = {
  kind: "known",
  coordinatorClosed: true,
  tasks: [task],
} as const;
function run(now: RunNow, worktree = true): BoardRun {
  return {
    runId: "r",
    items: ["s"],
    pipeline: "default",
    worktree,
    coordinator: "c",
    started: "2026-12-01T10:00:00Z",
    merged: false,
    now,
    starts: {},
    unmet: [],
  };
}
const finished = { ...ended, tasks: [task] };
const running = run({ ...finished, coordinatorClosed: false });
const stopped = run({ ...finished, tasks: [{ ...task, state: "failed" }] });
const states = [
  undefined,
  running,
  stopped,
  run(finished),
  run(finished, false),
  run({ ...finished, merged: true }),
  run({ ...finished, branchGone: true }),
  { ...run(finished), merged: true },
  run({ kind: "unknown" }),
  run({ kind: "unreadable", cause: "offline" }),
];
describe("board columns with no run, running, stopped, awaiting merge, direct, externally merged, branch deleted, merged here, unknown and unreadable runs", () => {
  const open = [
    "open",
    "active",
    "open",
    "active",
    "open",
    "open",
    "open",
    "open",
    "open",
    "open",
  ];
  const reviewing = [
    "active",
    "active",
    "open",
    "active",
    "active",
    "active",
    "active",
    "active",
    "active",
    "active",
  ];
  const done = [
    "done",
    "active",
    "done",
    "active",
    "done",
    "done",
    "done",
    "done",
    "done",
    "done",
  ];
  it.each([
    ["open", story, open],
    ["blocked", { ...story, blocked: ["x"] }, open],
    ["needs information", { ...story, disposition: "needs-info" }, open],
    ["needs a talk", { ...story, disposition: "ready-for-human" }, open],
    [
      "awaits review",
      { ...story, delivery: "built", awaitsReview: true },
      reviewing,
    ],
    ["unmet", { ...story, delivery: "unmet" }, reviewing],
    [
      "built without review",
      { ...story, delivery: "built", delivered: true },
      done,
    ],
    ["verified", { ...story, delivery: "verified", delivered: true }, done],
    ["accepted", { ...story, delivery: "accepted", delivered: true }, done],
    ["wontfix", { ...story, disposition: "wontfix" }, done],
    ["done todo", { ...story, type: "todo", delivered: true }, done],
    ["paid debt", { ...story, type: "debt", delivered: true }, done],
  ] as const)("%s", (_, item, expected) => {
    expect(states.map((state) => laneOf(item, phase(state)))).toEqual(expected);
  });
});

function input(): BoardInput {
  return {
    items: [story],
    tree: [
      { id: "e", title: "Epic", parent: null, type: "epic" },
      { id: "f", title: "Feature", parent: "e", type: "feature" },
    ],
    runs: [],
    defaultAgent: "builder",
    live: { workers: [], agents: [], sessions: [], stars: ["s"] },
    pipelines: [
      {
        name: "default",
        kind: "usable",
        coordinator: { agent: null, effort: null, model: null },
        pipelineFile: "pipeline",
        steps: [],
      },
    ],
    filters: { scope: "", todo: false, debt: false, done: "all" },
    now: 540000,
  };
}

it.each([
  ["today", ["todo"]],
  ["week", ["todo", "monday"]],
  ["all", ["todo", "monday", "sunday", "undated"]],
] as const)("limits Done to %s", (done, ids) => {
  const data = input();
  const delivered = { ...story, delivered: true };
  data.items = [
    { ...delivered, id: "undated" },
    { ...delivered, id: "sunday", deliveredAt: "2026-12-13T23:59:00" },
    { ...delivered, id: "monday", deliveredAt: "2026-12-14T00:00:00" },
    { ...delivered, id: "todo", type: "todo", done: "2026-12-17" },
  ];
  data.filters = { scope: "", todo: true, debt: false, done };
  data.now = Date.parse("2026-12-17T12:00:00");
  expect(columns(data, t).done.map((card) => card.item.id)).toEqual(ids);
});

it("orders deliveries by the verdict even when the older run finished later", () => {
  const data = input();
  data.items = [
    { ...story, delivered: true, deliveredAt: "2026-12-10T00:00:00Z" },
    {
      ...story,
      id: "later",
      delivered: true,
      deliveredAt: "2026-12-12T00:00:00Z",
    },
  ];
  data.runs = [run(finished, false)];
  expect(columns(data, t).done.map((card) => card.item.id)).toEqual([
    "later",
    "s",
  ]);
});

it("moves a waiting step above another run and times its dispatch, not the run", () => {
  const data = input();
  data.items.unshift({ ...story, id: "other" });
  data.runs = [
    { ...running, items: ["other"] },
    {
      ...run({
        ...finished,
        coordinatorClosed: false,
        tasks: [
          task,
          { taskId: "b", title: "s verify", worker: "worker", state: "open" },
        ],
      }),
      starts: { b: 60000 },
    },
  ];
  data.live.workers = [
    {
      story: "s",
      terminal: "worker",
      step: "verify",
      agent: "reviewer",
      state: "waiting",
    },
  ];
  expect(columns(data, t).active[0]).toMatchObject({
    reason: "Agent waiting for your answer",
    waiting: true,
    minutes: 8,
    agent: "reviewer",
    steps: [
      { name: "build", current: false },
      { name: "verify", current: true },
    ],
  });
  for (const worker of data.live.workers) worker.state = "working";
  expect(columns(data, t).active[1]?.reason).toBeNull();
});
it("marks missing information and unmerged work calmly and names blockers", () => {
  const data = input();
  data.items.push(
    { ...story, id: "needs", disposition: "needs-info" },
    { ...story, id: "merge" },
    { ...story, id: "blocked", blocked: ["f"] },
  );
  data.runs = [{ ...run(finished), items: ["merge"] }];
  const { open, active } = columns(data, t);
  expect(active[0]).toMatchObject({
    reason: "Merge missing",
    waiting: false,
    mergeMissing: true,
  });
  expect(open[0]).toMatchObject({
    reason: "Missing information",
    waiting: false,
  });
  expect(open[2]?.blocked).toEqual(["Feature"]);
  data.runs = [{ ...run(finished), items: ["merge"], unmet: ["merge"] }];
  expect(columns(data, t).active[0]?.reason).toBe("Review unmet");
});
it.each([
  ["", false, false, ["s", "b"]],
  ["", true, false, ["s", "b", "todo"]],
  ["", false, true, ["s", "b", "debt"]],
  ["e", true, true, ["s"]],
  ["f", true, true, ["s"]],
] as const)(
  "filters by scope %s, todos %s and debts %s",
  (scope, todo, debt, ids) => {
    const data = input();
    data.items.push(
      { ...story, id: "b", type: "bug", parent: null },
      { ...story, id: "todo", type: "todo", parent: null },
      { ...story, id: "debt", type: "debt", parent: null },
    );
    data.filters = { scope, todo, debt, done: "all" };
    expect(columns(data, t).open.map((c) => c.item.id)).toEqual(ids);
  },
);
