// The glide of the map's stars from their old to their new place, as a pure function of the time
// since it began: the HTML map hands its timing to the browser (svg.ts, `glide`), the herdr app's
// map paints each frame from it (views/map-state.js).

import type { Point } from "./model.ts";

/** The control points of the glide's cubic Bézier easing, as CSS names them. */
const CURVE = [0.3, 0.8, 0.2, 1] as const;

/**
 * How a star glides: `ms` long on the CSS `easing`; the layers behind the stars (lanes, waves,
 * pulse) stay hidden for the first `hidden` share of the eased way and fade in after.
 */
export const GLIDE = {
  ms: 900,
  easing: `cubic-bezier(${CURVE.join(",")})`,
  hidden: 0.4,
} as const;

/** A star glides only when it moved farther than this, in world px. */
const MOVED_PX = 0.5;

/** The ids of `after` whose point lies farther than `MOVED_PX` from their point in `before`. */
export function movedIds(
  before: Map<string, Point>,
  after: Map<string, Point>,
): string[] {
  return [...after]
    .filter(([id, p]) => {
      const was = before.get(id);
      return (
        was !== undefined && Math.hypot(was.x - p.x, was.y - p.y) > MOVED_PX
      );
    })
    .map(([id]) => id);
}

/** The share of the way done `ms` after the glide began: 0 at its start, 1 from its end on. */
export function glideShare(ms: number): number {
  if (ms <= 0) return 0;
  if (ms >= GLIDE.ms) return 1;
  return bezierAt(ms / GLIDE.ms);
}

/** Where a star gliding from `from` to `to` stands `ms` after the glide began. */
export function glidePoint(from: Point, to: Point, ms: number): Point {
  const share = glideShare(ms);
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
  };
}

/** The opacity of the layers behind the stars `ms` after the glide began. */
export function behindOpacity(ms: number): number {
  const share = glideShare(ms);
  return share <= GLIDE.hidden
    ? 0
    : (share - GLIDE.hidden) / (1 - GLIDE.hidden);
}

/**
 * The eased share at the time share `time` (0 to 1): the curve's y where its x is `time`, found
 * by bisection, as a browser computes `cubic-bezier()`.
 */
function bezierAt(time: number): number {
  const [x1, y1, x2, y2] = CURVE;
  const along = (s: number, a: number, b: number) =>
    3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2;
    if (along(middle, x1, x2) < time) low = middle;
    else high = middle;
  }
  return along((low + high) / 2, y1, y2);
}
