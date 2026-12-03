import { describe, expect, it } from "vitest";
import { redrawOnChange } from "../../src/host/plugin-ui/redraw.ts";

describe("redrawOnChange", () => {
  it("draws the first state and every changed one, but not a state equal to the last drawn", () => {
    let draws = 0;
    const redraw = redrawOnChange(() => {
      draws++;
    });
    redraw({ rows: ["a"] });
    redraw({ rows: ["a"] });
    expect(draws).toBe(1);
    redraw({ rows: ["a", "b"] });
    expect(draws).toBe(2);
    redraw({ rows: ["a"] });
    expect(draws).toBe(3);
  });

  it("draws a state again whose draw threw", () => {
    let fail = true;
    let draws = 0;
    const redraw = redrawOnChange(() => {
      draws++;
      if (fail) throw new Error("broken");
    });
    expect(() => redraw("same")).toThrow("broken");
    fail = false;
    redraw("same");
    expect(draws).toBe(2);
  });
});
