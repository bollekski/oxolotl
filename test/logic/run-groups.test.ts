import { describe, expect, it } from "vitest";
import { independentGroups } from "../../src/logic/pipeline/groups.ts";
import type { ItemStatus } from "../../src/logic/work.contract/index.ts";

// The groups a start with a worktree gives a run each (docs/domain-model.md, "Runs").

function story(id: string, blocked: string[] = []): ItemStatus {
  return {
    id,
    type: "story",
    title: id,
    parent: null,
    blockedBy: blocked,
    delivery: "open",
    delivered: false,
    awaitsReview: false,
    maturity: null,
    due: null,
    done: null,
    disposition: null,
    blocked,
    progress: {
      units: { open: 1, built: 0, verified: 0, unmet: 0, accepted: 0 },
      criteria: { ticked: 0, total: 0 },
    },
  };
}

const ids = (groups: { id: string }[][]) =>
  groups.map((group) => group.map(({ id }) => id));

describe("independent groups of a run's items", () => {
  it("gives each item a group of its own when none waits for another", () => {
    const groups = independentGroups(
      [{ id: "a" }, { id: "b" }],
      [story("a"), story("b")],
    );
    expect(ids(groups)).toEqual([["a"], ["b"]]);
  });

  it("keeps items that wait for each other, also through a third one, in one group in the order given", () => {
    const groups = independentGroups(
      [{ id: "c" }, { id: "x" }, { id: "a" }, { id: "b" }],
      [story("a"), story("b", ["a"]), story("c", ["b"]), story("x")],
    );
    expect(ids(groups)).toEqual([["c", "a", "b"], ["x"]]);
  });

  it("joins an item that waits for a container with the items of that container", () => {
    const groups = independentGroups(
      [{ id: "f/one" }, { id: "g/two" }, { id: "h/three" }],
      [story("f/one"), story("g/two", ["f"]), story("h/three", ["fx"])],
    );
    expect(ids(groups)).toEqual([["f/one", "g/two"], ["h/three"]]);
  });

  it("gives an item the status does not list, such as a debt, a group of its own", () => {
    const groups = independentGroups(
      [{ id: "a" }, { id: "debt/d" }],
      [story("a")],
    );
    expect(ids(groups)).toEqual([["a"], ["debt/d"]]);
  });
});
