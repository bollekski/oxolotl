import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import {
  columns,
  type Item,
  type Lane,
} from "../../src/host/plugin-ui/board/model.ts";
import {
  planMove,
  type Situation,
} from "../../src/host/plugin-ui/board/moves.ts";
import { liveInputs } from "../../src/host/plugin-ui/map/live-model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import type {
  BoardRun,
  EditablePipeline,
} from "../../src/host/ui-facade.contract/index.ts";

const t = textsFor("en", orca).board;
const pipelines = ["default", "quick"].map((name) => ({
  name,
  kind: "usable",
  steps: [],
})) as unknown as EditablePipeline[];

const item = (id: string, facts: Partial<Item> = {}): Item => ({
  id,
  title: id.toUpperCase(),
  type: "story",
  parent: null,
  blocked: [],
  disposition: null,
  delivery: "open",
  delivered: false,
  awaitsReview: false,
  done: null,
  ...facts,
});

function run(items: string[], state: "running" | "merge", worktree = true) {
  return {
    runId: "r1",
    items,
    pipeline: "default",
    worktree,
    coordinator: "c",
    started: "2026-12-01T10:00:00Z",
    merged: false,
    now: {
      kind: "known",
      coordinatorClosed: state === "merge",
      tasks: [
        {
          taskId: "a",
          title: `${items[0]} build`,
          worker: null,
          state: state === "merge" ? "completed" : "open",
        },
      ],
    },
    starts: {},
    unmet: [],
  } as BoardRun;
}

function plan(
  items: Item[],
  moved: string[],
  to: Lane,
  changes: Partial<Situation> = {},
) {
  const state: Situation = {
    runs: [],
    pipelines,
    worktree: true,
    pending: [],
    merging: new Set(),
    open: new Set(),
    titleOf: (id) => id.toUpperCase(),
    ...changes,
  };
  const lanes = columns(
    {
      items,
      tree: items.map((entry) => ({ ...entry, type: "story" as const })),
      runs: state.runs,
      live: liveInputs(null, null, []),
      pipelines,
      defaultAgent: "agent",
      filters: { scope: "", todo: false, debt: false, done: "all" },
      now: 0,
    },
    t,
  );
  state.open = new Set(lanes.open.map((card) => card.item.id));
  const cards = Object.values(lanes)
    .flat()
    .filter((card) => moved.includes(card.item.id));
  return planMove(cards, to, state, t);
}

describe("an allowed move", () => {
  it("starts one card with its own pipeline and the worktree setting", () => {
    expect(
      plan([item("a", { pipeline: "quick" })], ["a"], "active", {
        worktree: false,
      }),
    ).toEqual({
      kind: "start",
      text: "Starts with quick",
      start: { items: ["a"], pipeline: "quick", worktree: false },
    });
  });

  it("starts a group blockers first", () => {
    const cards = [item("a", { blocked: ["b"] }), item("b"), item("c")];
    expect(plan(cards, ["a", "b", "c"], "active")).toMatchObject({
      kind: "start",
      start: { items: ["b", "a", "c"], pipeline: "default" },
    });
  });

  it("leaves the pipeline of a mixed group open", () => {
    const cards = [item("a"), item("b", { pipeline: "quick" })];
    expect(plan(cards, ["a", "b"], "active")).toMatchObject({
      text: "One run for 2 cards. Asks for the pipeline.",
      start: { pipeline: null },
    });
  });

  it("opens a talk for a ready-for-human card alone", () => {
    const card = item("a", { disposition: "ready-for-human" });
    expect(plan([card], ["a"], "active").kind).toBe("talk");
  });

  it("merges the whole run when only the merge is missing", () => {
    const merging = run(["a", "b"], "merge");
    expect(
      plan([item("a"), item("b")], ["a", "b"], "done", { runs: [merging] }),
    ).toEqual({
      kind: "merge",
      text: "Merges the whole group into the base branch",
      run: merging,
    });
  });

  it("does nothing in the card's own column", () => {
    expect(plan([item("a")], ["a"], "open")).toEqual({
      kind: "stay",
      text: "",
    });
  });
});

describe("a refused move names its reason", () => {
  const blocked = [item("a", { blocked: ["b"] }), item("b")];
  const starting = { items: ["a"], pipeline: "default", worktree: false };
  it.each<[string, Item[], string[], Lane, Partial<Situation>, string]>([
    [
      "missing information",
      [item("a", { disposition: "needs-info" })],
      ["a"],
      "active",
      {},
      t.info,
    ],
    [
      "a missing triage",
      [item("a", { disposition: "needs-triage" })],
      ["a"],
      "active",
      {},
      t.triage,
    ],
    [
      "an open blocker left behind",
      blocked,
      ["a"],
      "active",
      {},
      "Blocked by “B”. Drag both together.",
    ],
    [
      "a blocker whose merge is missing",
      blocked,
      ["a"],
      "active",
      { runs: [run(["b"], "merge")] },
      "Blocked by “B” until it is merged",
    ],
    [
      "a blocker at work without a worktree",
      blocked,
      ["a"],
      "active",
      { worktree: false, runs: [run(["b"], "running", false)] },
      "Blocked by “B” until it is done",
    ],
    [
      "a blocker that is no card, such as a feature",
      [item("a", { blocked: ["f"] })],
      ["a"],
      "active",
      {},
      "Blocked by “f” until it is merged",
    ],
    [
      "a missing pipeline",
      [item("a", { pipeline: "gone" })],
      ["a"],
      "active",
      {},
      t.missing("gone"),
    ],
    [
      "another working run without a worktree",
      [item("a"), item("b")],
      ["a"],
      "active",
      { worktree: false, runs: [run(["b"], "running", false)] },
      "Without a worktree only one run works at a time. Now: “B”.",
    ],
    [
      "another start without a worktree",
      [item("b")],
      ["b"],
      "active",
      { worktree: false, pending: [{ ...starting, left: 3 }] },
      "Without a worktree only one run works at a time. Now: “A”.",
    ],
    [
      "a ready-for-human card among several",
      [item("a"), item("b", { disposition: "ready-for-human" })],
      ["a", "b"],
      "active",
      {},
      "“B” needs a talk first. Drag it alone.",
    ],
    [
      "a running card going back",
      [item("a")],
      ["a"],
      "open",
      { runs: [run(["a"], "running")] },
      "The run has begun. Tell its coordinator in the terminal.",
    ],
    [
      "a running card going to Done",
      [item("a")],
      ["a"],
      "done",
      { runs: [run(["a"], "running")] },
      "Not finished yet",
    ],
    [
      "an unmet review",
      [item("a")],
      ["a"],
      "done",
      { runs: [{ ...run(["a"], "merge"), unmet: ["a"] }] },
      t.unmet,
    ],
    [
      "an open card going to Done",
      [item("a")],
      ["a"],
      "done",
      {},
      "Only finished runs go to Done",
    ],
    [
      "a delivered card",
      [item("a", { delivered: true, delivery: "verified" })],
      ["a"],
      "active",
      {},
      "Already delivered",
    ],
  ])("%s", (_, items, moved, to, changes, text) => {
    expect(plan(items, moved, to, changes)).toEqual({ kind: "refused", text });
  });
});
