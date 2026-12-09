// The cubic Bézier easing of CSS (`cubic-bezier()`) as a pure function, for the map's motion that the
// herdr app's map paints frame by frame while the HTML map hands the same curve to the browser.

/** The control points x1, y1, x2, y2 of a cubic Bézier easing, as CSS names them. */
export type Curve = readonly [number, number, number, number];

/** The CSS name of `curve`, as a transition or animation takes it. */
export const cssEasing = (curve: Curve) => `cubic-bezier(${curve.join(",")})`;

/**
 * The eased share at the time share `time` (0 to 1): the curve's y where its x is `time`, found
 * by bisection, as a browser computes `cubic-bezier()`.
 */
export function easeAt(curve: Curve, time: number): number {
  const [x1, y1, x2, y2] = curve;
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
