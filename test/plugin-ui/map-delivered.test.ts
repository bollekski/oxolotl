// What the map shows as done against what Logic derives as delivered: the field is built from the
// answer of work.contract over stored items, so both rest on the same derivation.
import { assert, describe, expect, it } from "vitest";
import type {
  StoredUnit,
  StoredWorkItem,
  WorkStore,
} from "../../src/data/work-store.contract/index.ts";
import {
  buildField,
  type Field,
  GOAL,
  layout,
} from "../../src/host/plugin-ui/map/model.ts";
import { createWork } from "../../src/logic/work/index.ts";

const FEATURE = "f";

const feature: StoredWorkItem = {
  id: FEATURE,
  location: "reqs/f.md",
  type: "feature",
  title: FEATURE,
  parent: null,
  blockedBy: [],
  refs: [],
  disposition: null,
  body: "",
};

function story(
  slug: string,
  facts: Partial<StoredUnit> = {},
  ...blockers: string[]
): StoredUnit {
  return {
    id: `${FEATURE}/${slug}`,
    location: `reqs/f/${slug}.md`,
    type: "story",
    title: slug,
    parent: FEATURE,
    blockedBy: blockers.map((blocker) => `${FEATURE}/${blocker}`),
    refs: [],
    disposition: null,
    reviewRequired: false,
    built: null,
    verified: null,
    changes: null,
    pays: null,
    body: "",
    criteria: [{ text: "criterion", ticked: false, notes: [] }],
    ...facts,
  };
}

const refuse = async (): Promise<never> => {
  throw new Error("These tests only read the store.");
};

/** The field of the feature `f`, built from what the store lists. */
async function fieldOfStored(
  items: StoredWorkItem[],
  level: string | null = FEATURE,
) {
  const store: WorkStore = {
    watch: () => {
      throw new Error("This test only reads the store.");
    },
    list: async () => items,
    debts: async () => [],
    todos: async () => [],
    addTodo: refuse,
    add: refuse,
    setFact: refuse,
    removeFact: refuse,
    setText: refuse,
    checkpoint: refuse,
    setVerdict: refuse,
    setBuilt: refuse,
    setCriterion: refuse,
    move: refuse,
    remove: refuse,
    renameReferences: refuse,
    uncommitted: refuse,
    commit: refuse,
  };
  const work = createWork(store, { resolve: refuse }, () => "2026-11-25");
  return buildField(await work.status(), level, "P");
}

const fieldOf = (...stories: StoredUnit[]) =>
  fieldOfStored([feature, ...stories]);

/** The ids of the stars the map draws on a ring round the goal. */
function orbiting(field: Field): string[] {
  const { points, orbits } = layout(field, true);
  const distance = (id: string) => {
    const star = points.get(id);
    const goal = points.get(GOAL);
    assert(star !== undefined && goal !== undefined, `no place for ${id}`);
    return Math.hypot(star.x - goal.x, star.y - goal.y);
  };
  return field.stars
    .map((s) => s.id)
    .filter((id) => orbits.some((o) => Math.abs(distance(id) - o.r) < 1e-6));
}

const ticked = [{ text: "criterion", ticked: true, notes: [] }];
const builtOnly = { built: "abc" };
const verified = { built: "abc", verified: "abc v", criteria: ticked };

describe("map blockades", () => {
  it("reports an unknown blocker of a done story under an open feature", async () => {
    await expect(
      fieldOfStored(
        [feature, story("open"), story("done", builtOnly, "missing")],
        null,
      ),
    ).rejects.toMatchObject({
      problem: { kind: "unknownBlocker", item: "f/done", blocker: "f/missing" },
    });
  });

  it("does not lift the saved blocker of a wontfix story to its open feature", async () => {
    const field = await fieldOfStored(
      [
        feature,
        { ...feature, id: "g", title: "g" },
        story("open"),
        story("dropped", { disposition: "wontfix", blockedBy: ["g"] }),
      ],
      null,
    );
    expect(field.edges).toEqual([
      { from: "f", to: GOAL },
      { from: "g", to: GOAL },
    ]);
    expect(field.stars.find((star) => star.id === "f")?.state).toBe("free");
  });

  it("draws a guest lane from a blocker the feature inherits from its epic", async () => {
    const field = await fieldOfStored([
      { ...feature, type: "epic", id: "e", blockedBy: ["g"] },
      { ...feature, parent: "e" },
      { ...feature, id: "g", title: "g" },
      story("open"),
      story("done", builtOnly),
    ]);
    expect(field.edges.filter((edge) => edge.from === "g")).toEqual([
      { from: "g", to: "f/open" },
    ]);
    expect(orbiting(field)).toEqual(["f/done"]);
  });
});

describe("a done star", () => {
  it.each([
    ["with the check mark of a verified story", verified, "verified"],
    ["built without review", builtOnly, "built"],
  ])(
    "%s counts as closed and moves into orbit while an open story depends on it",
    async (_, facts, delivery) => {
      const field = await fieldOf(
        story("done", facts),
        story("next", {}, "done"),
      );
      expect(field.stars.map((s) => [s.id, s.delivery, s.state])).toEqual([
        ["f/done", delivery, "closed"],
        ["f/next", "open", "free"],
      ]);
      expect(orbiting(field)).toEqual(["f/done"]);
    },
  );

  it("moves into orbit together with its chain built without review", async () => {
    const field = await fieldOf(
      story("1", builtOnly),
      story("2", builtOnly, "1"),
      story("3", builtOnly, "2"),
      story("4", {}, "3", "1"),
    );
    expect(orbiting(field)).toEqual(["f/1", "f/2", "f/3"]);
    // A met blocker draws no lane; each star without an open dependent keeps its lane to the goal.
    expect(field.edges).toEqual([
      { from: "f/1", to: "@goal" },
      { from: "f/2", to: "@goal" },
      { from: "f/3", to: "@goal" },
      { from: "f/4", to: "@goal" },
    ]);
  });

  it("moves into orbit although its own blocker is open, which then leads to the goal", async () => {
    const field = await fieldOf(story("1"), story("2", builtOnly, "1"));
    expect(orbiting(field)).toEqual(["f/2"]);
    expect(field.edges).toEqual([
      { from: "f/1", to: "@goal" },
      { from: "f/2", to: "@goal" },
    ]);
  });

  it("moves into orbit although its feature waits: the feature's blocker leads to the open stars alone", async () => {
    const field = await fieldOfStored([
      { ...feature, blockedBy: ["g"] },
      { ...feature, id: "g", title: "g" },
      story("done", builtOnly),
      story("next", {}, "done"),
    ]);
    expect(orbiting(field)).toEqual(["f/done"]);
    expect(field.edges.filter((e) => e.from === "g")).toEqual([
      { from: "g", to: "f/next" },
    ]);
  });
});

describe("a story that awaits its review", () => {
  it("stays on the field and holds its dependents, while its done blocker moves into orbit", async () => {
    const field = await fieldOf(
      story("1", builtOnly),
      story("2", { built: "abc", reviewRequired: true }, "1"),
      story("3", {}, "2"),
    );
    expect(field.stars.map((s) => [s.id, s.state])).toEqual([
      ["f/1", "closed"],
      ["f/2", "free"],
      ["f/3", "blocked"],
    ]);
    expect(orbiting(field)).toEqual(["f/1"]);
    expect(field.edges).toContainEqual({ from: "f/2", to: "f/3" });
  });
});
