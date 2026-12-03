// The camera of the map (map.ts): the view of the field, its ride between levels, and the input
// that moves it: pan, pinch, wheel, the double tap that returns to rest, and a press on a star. The
// arithmetic comes from model.ts; this module only holds the state and the listeners.
import { signLift } from "./live-model.ts";
import { type Point, reveal, sightWidth, type View, zoomAt } from "./model.ts";

/** The camera ride when the level changes; the CSS transition of `.k-world.k-ride` in css.ts lasts as long. */
export const RIDE_MS = 320;
/** A press that moves farther than this pans instead of clicking. */
const DRAG_PX = 4;
/** Two taps on the empty field within this time and distance return it to the rest position. */
const DOUBLE_MS = 500;
const DOUBLE_PX = 10;

type CameraHost = {
  /** The layer the view transforms. */
  world: SVGGElement;
  /** The surface that hears pointer, wheel and keys. */
  canvas: SVGSVGElement;
  /** The level whose view the user moves, '' for the project. */
  key: () => string;
  /** The rest position of the field drawn now. */
  rest: () => View;
  /** A click, Enter or Space on a star. */
  activate: (id: string) => void;
  /** A click on the badge of the agent at a star (`.k-peek`): a peek into its terminal. */
  peek: (id: string) => void;
};

export type Camera = {
  /** Shows `next` at once. */
  apply: (next: View) => void;
  /** Moves from `start` (null: from where it stands) to `end` in `RIDE_MS`; without motion it jumps. */
  ride: (start: View | null, end: View) => void;
  /** Ends a ride under way. */
  stop: () => void;
  /** The stored view of the level or its rest position. */
  target: () => View;
  /** Takes the rest position unless the user moved this level. */
  settle: () => void;
  /** Another layout: every stored view belongs to the old one, and a ride under way ends. */
  forget: () => void;
  /**
   * Rides just far enough that the world point `p` lies in sight, as for a star the keyboard
   * reached, and out from under a `panel` over the field's top right corner; the level keeps that view.
   */
  follow: (p: Point, panel?: { width: number; height: number }) => void;
};

/** How far inside the field's edge `follow` brings a point, room for a star and its label. */
const FOLLOW_MARGIN = 80;

/** Wires the camera to `host.canvas`; the listeners live as long as the page. */
export function createCamera(host: CameraHost): Camera {
  const { world, canvas } = host;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  /** The view per level the user panned or zoomed. */
  const views = new Map<string, View>();
  let view: View = { x: 0, y: 0, k: 1 };
  let rideEnd = 0;

  function apply(next: View): void {
    view = next;
    world.style.transform = `translate(${next.x}px,${next.y}px) scale(${next.k})`;
    world.style.setProperty("--k-lift", String(signLift(next.k)));
  }
  function stop(): void {
    clearTimeout(rideEnd);
    world.classList.remove("k-ride");
  }
  function ride(start: View | null, end: View): void {
    stop();
    if (reduced.matches) {
      apply(end);
      return;
    }
    if (start !== null) {
      apply(start);
      world.getBoundingClientRect();
    }
    world.classList.add("k-ride");
    apply(end);
    rideEnd = window.setTimeout(
      () => world.classList.remove("k-ride"),
      RIDE_MS,
    );
  }
  const target = () => views.get(host.key()) ?? host.rest();
  const touched = (next: View) => {
    apply(next);
    views.set(host.key(), next);
  };
  listen(host, {
    view: () => view,
    touched,
    stop,
    home: () => {
      views.delete(host.key());
      ride(null, host.rest());
    },
  });
  return {
    apply,
    ride,
    stop,
    target,
    settle: () => {
      if (!views.has(host.key())) apply(host.rest());
    },
    forget: () => {
      views.clear();
      stop();
    },
    follow: (p, panel = { width: 0, height: 0 }) => {
      const box = canvas.getBoundingClientRect();
      const cover = { ...panel, y: p.y * view.k + view.y };
      const next = reveal(
        view,
        p,
        sightWidth(box.width, cover, FOLLOW_MARGIN),
        box.height,
        FOLLOW_MARGIN,
      );
      if (next === view) return;
      views.set(host.key(), next);
      ride(null, next);
    },
  };
}

/** What the listeners need from the camera. */
type Steer = {
  /** The view shown now. */
  view: () => View;
  /** Shows `next` and keeps it for the level, after the user moved it. */
  touched: (next: View) => void;
  /** Ends a ride under way. */
  stop: () => void;
  /** Returns the level to its rest position. */
  home: () => void;
};

/**
 * Pan with one pointer, pinch with two, zoom with the wheel; a click or Enter on a star activates it,
 * a double tap on the empty field calls `home`.
 */
function listen(host: CameraHost, steer: Steer): void {
  listenPointers(host, steer);
  listenWheel(host.canvas, steer);
  listenKeys(host);
}

/** Where `event` lies on `canvas`. */
function localTo(
  canvas: SVGSVGElement,
  event: { clientX: number; clientY: number },
): Point {
  const box = canvas.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

/** The id of the star a press on `target` hits, or null off the stars. */
function starAt(target: EventTarget | null): string | null {
  const star =
    target instanceof Element ? target.closest(".k-star[data-id]") : null;
  return star === null ? null : star.getAttribute("data-id");
}

/** The star a press on `target` hits and whether it hit the star's badge; null off the stars. */
function pressAt(
  target: EventTarget | null,
): { id: string; badge: boolean } | null {
  const id = starAt(target);
  if (id === null || !(target instanceof Element)) return null;
  return { id, badge: target.closest(".k-peek") !== null };
}

function listenPointers(host: CameraHost, steer: Steer): void {
  const { canvas } = host;
  const pointers = new Map<number, Point>();
  let pressed: { id: string; badge: boolean } | null = null;
  let moved = false;
  const tap = doubleTap(steer.home);
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    steer.stop();
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, localTo(canvas, event));
    if (pointers.size === 1) {
      moved = false;
      pressed = pressAt(event.target);
    } else pressed = null;
  });
  canvas.addEventListener("pointermove", (event) => {
    const last = pointers.get(event.pointerId);
    if (last === undefined) return;
    const now = localTo(canvas, event);
    const v = steer.view();
    if (pointers.size === 1) {
      if (!moved && Math.hypot(now.x - last.x, now.y - last.y) < DRAG_PX)
        return;
      moved = true;
      pointers.set(event.pointerId, now);
      steer.touched({ ...v, x: v.x + now.x - last.x, y: v.y + now.y - last.y });
      return;
    }
    const other = otherPointer(pointers, event.pointerId);
    pointers.set(event.pointerId, now);
    moved = true;
    const next = pinch(v, last, now, other);
    if (next !== null) steer.touched(next);
  });
  const release = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size === 0 && !moved && event.type === "pointerup") {
      if (pressed?.badge === true) host.peek(pressed.id);
      else if (pressed !== null) host.activate(pressed.id);
      else tap(localTo(canvas, event), event.timeStamp);
    }
    if (pointers.size === 0) pressed = null;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
}

/** Any pointer of `pointers` but `id`; a pinch has two. */
function otherPointer(pointers: Map<number, Point>, id: number): Point {
  for (const [other, at] of pointers) if (other !== id) return at;
  throw new Error(
    "map: a pinch found no second pointer; a bug in listenPointers() of src/host/plugin-ui/map/camera.ts, report it",
  );
}

/** The zoom of two fingers, following their distance around their middle; null while they touch one spot. */
function pinch(v: View, last: Point, now: Point, other: Point): View | null {
  const before = Math.hypot(last.x - other.x, last.y - other.y);
  if (before === 0) return null;
  const after = Math.hypot(now.x - other.x, now.y - other.y);
  return zoomAt(
    v,
    after / before,
    (now.x + other.x) / 2,
    (now.y + other.y) / 2,
  );
}

/** Takes the taps on the empty field and calls `home` on the second of two close in time and place. */
function doubleTap(home: () => void): (at: Point, timeStamp: number) => void {
  let lastTap: { at: number; x: number; y: number } | null = null;
  return (at, timeStamp) => {
    if (
      lastTap !== null &&
      timeStamp - lastTap.at < DOUBLE_MS &&
      Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < DOUBLE_PX
    ) {
      lastTap = null;
      home();
    } else lastTap = { at: timeStamp, ...at };
  };
}

/** The wheel zooms; a trackpad pinch arrives as a wheel with ctrlKey and smaller steps. */
function listenWheel(canvas: SVGSVGElement, steer: Steer): void {
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      steer.stop();
      const at = localTo(canvas, event);
      steer.touched(
        zoomAt(
          steer.view(),
          Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)),
          at.x,
          at.y,
        ),
      );
    },
    { passive: false },
  );
}

/** Enter or Space on a star activates it. */
function listenKeys(host: CameraHost): void {
  host.canvas.addEventListener("keydown", (event) => {
    const pressed = starAt(event.target);
    if (pressed === null || (event.key !== "Enter" && event.key !== " "))
      return;
    event.preventDefault();
    host.activate(pressed);
  });
}
