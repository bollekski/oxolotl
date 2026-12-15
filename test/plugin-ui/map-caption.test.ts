import { describe, expect, it } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import { starCaption } from "../../src/host/plugin-ui/map/caption.ts";
import type { Star } from "../../src/host/plugin-ui/map/model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";

const en = textsFor("en", orca);

// Story portable-views/170: the HTML map and the herdr app mod's map label a star with the same words.

const star = (over: Partial<Star>): Star => ({
  id: "f/a",
  type: "story",
  title: "Short",
  state: "free",
  rank: 0,
  ring: null,
  outer: null,
  guest: false,
  bug: false,
  delivery: null,
  progress: null,
  review: false,
  ...over,
});

describe("a star's caption", () => {
  it("cuts a title past 34 characters with …", () => {
    expect(
      starCaption(
        star({ title: "A title that runs on far past the label" }),
        en,
      ).label,
    ).toBe("A title that runs on far past the…");
  });

  it.each([
    [star({}), { label: "Short", facts: [], detail: ["f/a"] }],
    [
      star({ state: "blocked", delivery: "built" }),
      {
        label: "Short",
        facts: ["built", "blocked"],
        detail: ["f/a", "built", "blocked"],
      },
    ],
    [
      star({ ring: { state: "free", done: 4, total: 5 } }),
      { label: "Short", facts: ["4 of 5"], detail: ["f/a", "4 of 5"] },
    ],
    [star({ guest: true }), { label: "f/a", facts: [], detail: [] }],
  ])("of %j names id, delivery, state and ring", (given, caption) => {
    expect(starCaption(given, en)).toEqual(caption);
  });
});
