// The keyboard and the pointer on the stars of the map (map.ts): the field is one tab stop, the
// arrow keys step from star to star, Esc steps back, and the star under the pointer or the focus
// lights its lanes and names its neighbours. Where an arrow leads comes from model.ts; this module
// only holds the tab stop and the listeners.
import { type Point, STEPS, type StepKey, stepTo } from "./model.ts";
import { showInFront } from "./svg.ts";

type FocusHost = {
  /** The surface that hears the keys and the pointer. */
  canvas: SVGSVGElement;
  /**
   * An HTML element around `canvas` that hears the focus moving: Chromium makes an SVG element
   * with focus listeners focusable itself, so a click on the empty field would take the focus.
   */
  frame: HTMLElement;
  /** The layer that holds the lanes and stars; map.ts redraws it. */
  world: SVGGElement;
  /** Esc on a star: close the node panel, or go up a level. */
  escape: () => void;
  /** Brings the world point of the star the keyboard reached into sight. */
  follow: (p: Point) => void;
};

export type StarFocus = {
  /** Whether a star holds the focus now; ask before the world is redrawn. */
  held: () => boolean;
  /** The star that takes the tab stop at the next draw, such as the door the field came out of. */
  prefer: (id: string) => void;
  /**
   * After a redraw with the stars at `points`: marks the tab stop, the star that had it or else
   * `fallback`, and gives it the focus again when a star `held` it before.
   */
  drawn: (
    points: Map<string, Point>,
    fallback: string | null,
    refocus: boolean,
  ) => void;
};

const isStep = (key: string): key is StepKey => key in STEPS;

/** Wires the stars' keys and pointer to `host.canvas`; the listeners live as long as the page. */
export function createStarFocus(host: FocusHost): StarFocus {
  const { canvas, world } = host;
  /** The star the tab stop rests on; null in a field without stars. */
  let stop: string | null = null;
  let points = new Map<string, Point>();
  /** The star whose lanes are lit now. */
  let lit: string | null = null;

  const starOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest(".k-star[data-id]") : null;
  const nodeOf = (id: string) =>
    world.querySelector(`.k-star[data-id="${CSS.escape(id)}"]`);

  /**
   * Lights the lanes of `id` and shows the labels of the stars at their other ends, and unfolds its
   * own label above every other star; null darkens them.
   */
  function light(id: string | null): void {
    if (id === lit) return;
    lit = id;
    for (const node of world.querySelectorAll(".k-near, .k-lit"))
      node.classList.remove("k-near", "k-lit");
    const front = world.querySelector(".k-front-lit");
    if (front !== null) showInFront(front, id);
    if (id === null) return;
    // A class, not :hover: the copy in front matches it, as it matches no pointer.
    nodeOf(id)?.classList.add("k-lit");
    for (const lane of world.querySelectorAll<SVGElement>(".k-lane")) {
      const other =
        lane.dataset.from === id
          ? lane.dataset.to
          : lane.dataset.to === id
            ? lane.dataset.from
            : undefined;
      if (other === undefined) continue;
      lane.classList.add("k-near");
      nodeOf(other)?.classList.add("k-near");
    }
  }

  function move(id: string): void {
    const node = nodeOf(id);
    if (!(node instanceof SVGElement))
      throw new Error(
        `map: the arrow key led to ${id}, which the field does not draw; a bug in stepTo() of src/host/plugin-ui/map/model.ts, report it`,
      );
    if (stop !== null) nodeOf(stop)?.setAttribute("tabindex", "-1");
    stop = id;
    node.setAttribute("tabindex", "0");
    node.focus({ preventScroll: true });
    const p = points.get(id);
    if (p === undefined)
      throw new Error(
        `map: the star ${id} has no point in the layout; a bug in layout() of src/host/plugin-ui/map/model.ts, report it`,
      );
    host.follow(p);
  }

  canvas.addEventListener("keydown", (event) => {
    const id = starOf(event.target)?.getAttribute("data-id");
    if (id === undefined || id === null) return;
    if (event.key === "Escape") {
      event.preventDefault();
      host.escape();
      return;
    }
    if (!isStep(event.key)) return;
    event.preventDefault();
    const next = stepTo(points, id, event.key);
    if (next !== null) move(next);
  });
  host.frame.addEventListener("focusin", (event) => {
    const id = starOf(event.target)?.getAttribute("data-id");
    if (id === undefined || id === null) return;
    stop = id;
    // A star keeps the focus after a click, and a redraw gives it to another one: only the
    // keyboard's focus shows, or its label and lanes would stay lit without a pointer on them.
    if (
      event.target instanceof Element &&
      event.target.matches(":focus-visible")
    )
      light(id);
  });
  host.frame.addEventListener("focusout", () => light(null));
  // Only a moving pointer lights: Chromium sends a still one over again after each redraw, which
  // would take the light from the star the keyboard reached.
  canvas.addEventListener("pointermove", (event) => {
    if (event.movementX === 0 && event.movementY === 0) return;
    light(starOf(event.target)?.getAttribute("data-id") ?? null);
  });
  canvas.addEventListener("pointerleave", () => light(null));

  return {
    held: () =>
      document.activeElement !== null && world.contains(document.activeElement),
    prefer: (id) => {
      stop = id;
    },
    drawn: (next, fallback, refocus) => {
      points = next;
      lit = null;
      if (stop === null || !points.has(stop)) stop = fallback;
      if (stop === null) return;
      const node = nodeOf(stop);
      if (!(node instanceof SVGElement))
        throw new Error(
          `map: the tab stop ${stop} has no star in the field drawn; a bug in drawField() of src/host/plugin-ui/map/map.ts, report it`,
        );
      node.setAttribute("tabindex", "0");
      if (refocus) node.focus({ preventScroll: true });
    },
  };
}
