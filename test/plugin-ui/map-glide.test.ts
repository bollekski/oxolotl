import { describe, expect, it } from "vitest";
import {
  behindOpacity,
  GLIDE,
  glidePoint,
  movedIds,
} from "../../src/host/plugin-ui/map/glide.ts";

// Story portable-views/190: the glide of the map's stars as a pure function of time, which the
// herdr app's map paints frame by frame and whose timing the HTML map hands to the browser.

describe("the glide of a star", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 100, y: -200 };

  it.each([
    // cubic-bezier(.3,.8,.2,1) at half the time: x(s) = 0.5 at s ≈ 0.710547, y(s) ≈ 0.940030.
    [0, { x: 0, y: 0 }],
    [450, { x: 94.003, y: -188.006 }],
    [900, { x: 100, y: -200 }],
    [1200, { x: 100, y: -200 }],
  ])("stands %i ms after it began at %j", (ms, point) => {
    const at = glidePoint(from, to, ms);
    expect(at.x).toBeCloseTo(point.x, 3);
    expect(at.y).toBeCloseTo(point.y, 3);
  });

  it("runs on the HTML map's curve for 900 ms", () => {
    expect(GLIDE).toEqual({
      ms: 900,
      easing: "cubic-bezier(0.3,0.8,0.2,1)",
      hidden: 0.4,
    });
  });
});

describe("the layers behind the stars", () => {
  it.each([
    [0, 0],
    // At 300 ms the eased share is about 0.8258, so (0.8258 - 0.4) / 0.6.
    [300, 0.7096],
    [900, 1],
  ])("at %i ms show at opacity %d", (ms, opacity) => {
    expect(behindOpacity(ms)).toBeCloseTo(opacity, 3);
  });
});

describe("the stars that glide", () => {
  it("are those that moved more than half a pixel", () => {
    const before = new Map([
      ["a", { x: 0, y: 0 }],
      ["b", { x: 0, y: 0 }],
    ]);
    const after = new Map([
      ["a", { x: 0.4, y: 0 }],
      ["b", { x: 0.6, y: 0 }],
      ["c", { x: 9, y: 9 }],
    ]);
    expect(movedIds(before, after)).toEqual(["b"]);
  });
});
