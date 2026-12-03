// The walk through the stars with an open review: src/host/plugin-ui/map/review-model.ts.
import { describe, expect, it } from "vitest";
import {
  nextReview,
  openReviews,
} from "../../src/host/plugin-ui/map/review-model.ts";
import type {
  ItemStatus,
  WorkItemType,
} from "../../src/logic/work.contract/index.ts";

const item = (
  id: string,
  type: WorkItemType,
  over: Partial<ItemStatus> = {},
): ItemStatus => ({
  id,
  type,
  title: id,
  parent: null,
  blockedBy: [],
  delivery: "built",
  delivered: false,
  awaitsReview: true,
  maturity: null,
  due: null,
  done: null,
  disposition: null,
  blocked: [],
  progress: {
    units: { open: 0, built: 0, verified: 0, unmet: 0, accepted: 0 },
    criteria: { ticked: 0, total: 0 },
  },
  ...over,
});

describe("openReviews", () => {
  it("lists the stories and bugs that await their review, by id", () => {
    const items = [
      item("f/030", "bug"),
      item("f/010", "story"),
      item("f/020", "story", { awaitsReview: false }),
      item("f", "feature", { awaitsReview: null }),
    ];
    expect(openReviews(items)).toEqual(["f/010", "f/030"]);
  });

  it("leaves out what the map draws no star for, and what is wontfix", () => {
    const items = [
      item("todos/a", "todo"),
      item("f/010", "story", { disposition: "wontfix" }),
    ];
    expect(openReviews(items)).toEqual([]);
  });
});

describe("nextReview", () => {
  const reviews = ["a", "b"];

  it("walks the reviews round, starting at the first", () => {
    expect(nextReview(reviews, null)).toBe("a");
    expect(nextReview(reviews, "a")).toBe("b");
    expect(nextReview(reviews, "b")).toBe("a");
  });

  it("starts anew when the star shown last waits no more, and finds none without reviews", () => {
    expect(nextReview(reviews, "gone")).toBe("a");
    expect(nextReview([], "a")).toBeNull();
  });
});
