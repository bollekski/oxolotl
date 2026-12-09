import { describe, expect, it } from "vitest";
import {
  beatShare,
  glintAt,
  pulseLight,
  RIDE,
  rideView,
  waveAt,
} from "../../src/host/plugin-ui/map/motion.ts";
import { DEFAULT_PULSE } from "../../src/host/ui-facade.contract/index.ts";

// Story portable-views/200: the map's motion as pure functions of time, which the herdr app's map
// paints frame by frame and whose timing the HTML map hands to the browser.

describe("a wave", () => {
  it.each([
    // From the halo at 0.6 to 2.2 times at 0 within the first 45 % of the period.
    [0, { scale: 1, opacity: 0.6 }],
    // 20 % is 4/9 of the way: 1 + 1.2 · 4/9 and 0.6 · 5/9.
    [0.2, { scale: 1.533333, opacity: 0.333333 }],
    [0.45, { scale: 2.2, opacity: 0 }],
    [0.8, { scale: 2.2, opacity: 0 }],
  ])("at %d of its period grows %j", (share, wave) => {
    const at = waveAt(share);
    expect(at.scale).toBeCloseTo(wave.scale, 5);
    expect(at.opacity).toBeCloseTo(wave.opacity, 5);
  });
});

describe("a glint", () => {
  it.each([
    [0, { scale: 1, lit: 0 }],
    [0.03, { scale: 1.4, lit: 0.5 }],
    [0.06, { scale: 1.8, lit: 1 }],
    // Halfway back: 0.21 is half of 0.06 to 0.36.
    [0.21, { scale: 1.4, lit: 0.5 }],
    [0.36, { scale: 1, lit: 0 }],
  ])("at %d of its period stands at %j", (share, glint) => {
    const at = glintAt(share);
    expect(at.scale).toBeCloseTo(glint.scale, 5);
    expect(at.lit).toBeCloseTo(glint.lit, 5);
  });
});

describe("the beat of a wave or glint", () => {
  // The default pulse: gap 300 px at 70 px/s, a period of 300/70 s.
  const period = 300 / 70;

  it.each([
    // Upright the head reaches y = -140 after 2 s, horizontal x = 140 after 2 s.
    [{ x: 0, y: -140 }, false, 2, 0, 0],
    [{ x: 140, y: 0 }, true, 2, 0, 0],
    [{ x: 0, y: -140 }, false, 2 + period / 4, 0, 0.25],
    // Half a period later, as the reached goal's second wave.
    [{ x: 0, y: -140 }, false, 2, period / 2, 0.5],
  ])(
    "at %j (horizontal %s) %d s in, shifted %d s, has run %d",
    (p, horizontal, seconds, shift, share) => {
      expect(
        beatShare(p, horizontal, seconds, DEFAULT_PULSE, shift),
      ).toBeCloseTo(share, 5);
    },
  );
});

describe("the pulse along a lane", () => {
  // The default pulse: length 90, a front of 18 px, the head at 70 px after 1 s.
  it.each([
    // Upright the head is at y = -70: dark ahead of it, rising over 18 px behind, fading by 90.
    [{ x: 0, y: -80 }, false, 0],
    [{ x: 0, y: -70 }, false, 0],
    [{ x: 0, y: -61 }, false, 0.5],
    [{ x: 0, y: -52 }, false, 1],
    [{ x: 0, y: -16 }, false, 0.5],
    [{ x: 0, y: 20 }, false, 0],
    // Horizontal the head is at x = 70.
    [{ x: 61, y: 0 }, true, 0.5],
    [{ x: 79, y: 0 }, true, 0],
  ])("at %j (horizontal %s) after 1 s shines %d", (p, horizontal, light) => {
    expect(pulseLight(p, horizontal, 1, DEFAULT_PULSE)).toBeCloseTo(light, 5);
  });
});

describe("the camera's ride", () => {
  const from = { x: 0, y: 0, k: 1 };
  const to = { x: 200, y: -100, k: 2 };

  it.each([
    [0, { x: 0, y: 0, k: 1 }],
    // cubic-bezier(.2,.7,.25,1) at half the time: x(s) = 0.5 at s ≈ 0.707281, y(s) ≈ 0.920376.
    [160, { x: 184.075, y: -92.038, k: 1.920376 }],
    [320, { x: 200, y: -100, k: 2 }],
    [500, { x: 200, y: -100, k: 2 }],
  ])("stands %i ms in at %j", (ms, view) => {
    const at = rideView(from, to, ms);
    expect(at.x).toBeCloseTo(view.x, 1);
    expect(at.y).toBeCloseTo(view.y, 1);
    expect(at.k).toBeCloseTo(view.k, 3);
  });

  it("runs 320 ms on the HTML map's curve", () => {
    expect(RIDE).toEqual({ ms: 320, easing: "cubic-bezier(0.2,0.7,0.25,1)" });
  });
});
