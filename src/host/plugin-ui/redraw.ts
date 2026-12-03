/**
 * Wraps a view's `draw` so that it runs only for a state other than the one it drew last. A new
 * DOM for the same state restarts every animation and drops hover, focus and scroll; during a run,
 * polls bring the same state every few seconds, and the view would flicker. A `draw` that throws
 * leaves its state undrawn, so the next call tries again.
 */
export function redrawOnChange(draw: () => void): (state: unknown) => void {
  let drawn: string | null = null;
  return (state) => {
    const next = JSON.stringify(state);
    if (next === drawn) return;
    draw();
    drawn = next;
  };
}
