// The map of the pane without drawing (views/map.js draws it): the field of one level of the
// project's work items, the camera on it, the star the keyboard stands on, the open node panel and
// who works where. What it shows and where an arrow leads come from the HTML map's model
// (src/host/plugin-ui/map/model.ts and live-model.ts, bundled to bridge/map.js), handed in as
// `model` so the tests run on the sources.

/**
 * The room the rest position keeps around the field's points, in the pane's px: half a label on
 * either side, a badge above, a label and its detail line below. A narrow pane gives up to half its
 * side room, so the points keep half its width.
 */
const FIELD_ROOM = { side: 112, above: 48, below: 56 };
/** A label is at most and at least this wide, in the pane's px. */
const LABEL_WIDTH = { min: 96, max: 224 };
/** The px between two labels of one row. */
const LABEL_SPACE = 8;
/** Stars less than this apart along the rank axis share a row, in world px. */
const ROW_NEAR = 40;
/** How far inside the field's edge the camera brings the star the keyboard reached. */
const FOLLOW_MARGIN = 56;
/** One press of + or − zooms by this factor. */
export const ZOOM_STEP = 1.25;
/** A press that moves farther than this pans instead of clicking. */
const DRAG_PX = 4;
/** How strongly the wheel zooms per pixel it scrolls, as in the HTML map. */
const WHEEL_ZOOM = 0.0015;
/** How often the map asks again; the HTML map rests as long after each answer. */
export const LIVE_EVERY_MS = 2000;
/** How often the map paints a frame while anything moves: 24 a second (docs/herdr-facts.md, "Motion"). */
export const FRAME_MS = 40;
/** The pane px between two points the pulse samples along a lane. */
const PULSE_SAMPLE_PX = 4;

/** The app's names of the arrow keys, as the HTML map's model names them. */
const ARROWS = {
  right: "ArrowRight",
  left: "ArrowLeft",
  down: "ArrowDown",
  up: "ArrowUp",
};

/** Whether `key` is one of the arrow keys the map steps with. */
export const isArrow = (key) => Object.hasOwn(ARROWS, key);

/**
 * The work items of a `work.list` answer; null when the project has none to show (no work store
 * yet, not set up). An answer that names a failure throws it.
 */
export function workOf(answer) {
  switch (answer.kind) {
    case "content":
      return answer;
    case "empty":
    case "not-set-up":
      return null;
    case "error":
      throw new Error(answer.cause);
    case "no-workspace":
      throw new Error(
        `work.list found no workspace: ${JSON.stringify(answer.problem)}`,
      );
    default:
      throw new Error(
        `work.list answered a kind this map does not know: ${JSON.stringify(answer).slice(0, 200)}`,
      );
  }
}

/** Whether the map has nothing to draw: no work store, or no star on any level and no todo. */
export function isEmptyWork(model, answer) {
  return (
    answer.kind !== "content" ||
    (model.starIdsOf(answer.items).length === 0 && answer.todos.length === 0)
  );
}

/** The target of "Start" for an open or built story, bug or todo; null for every other item. */
export function startTarget(item) {
  const built = item.delivery === "built";
  const open =
    ["story", "bug", "todo"].includes(item.type) &&
    item.delivered !== true &&
    item.disposition !== "wontfix";
  return open || built ? { id: item.id, title: item.title, built } : null;
}

/** The run of the node panel's "Start": the pane opens the start of `target` with the click's `cx`. */
export const startAction = (pane, target) => (cx) => pane.startAt(target, cx);

/**
 * The view that spreads `extent` (world px) over a field `size` (the pane's px) with
 * `FIELD_ROOM` around it, zoomed as far as the field's width or height allows up to the HTML
 * map's largest zoom, and centred. It may go below the smallest zoom, which bounds the user's
 * zoom only: a horizontal field in a narrow pane fits no other way.
 */
export function fitField(model, extent, size) {
  const side = Math.min(FIELD_ROOM.side, size.width / 4);
  const inner = {
    width: size.width - 2 * side,
    height: size.height - FIELD_ROOM.above - FIELD_ROOM.below,
  };
  const w = extent.maxX - extent.minX;
  const h = extent.maxY - extent.minY;
  const fits = [
    ...(w === 0 ? [] : [inner.width / w]),
    ...(h === 0 ? [] : [inner.height / h]),
  ];
  const k = fits.length === 0 ? 1 : Math.min(model.MAX_ZOOM, ...fits);
  return {
    x: side + inner.width / 2 - ((extent.minX + extent.maxX) / 2) * k,
    y:
      FIELD_ROOM.above +
      inner.height / 2 -
      ((extent.minY + extent.maxY) / 2) * k,
    k,
  };
}

/**
 * The commands of a lane's SVG path from `lanePath()` or `goalLanePath()` of the HTML map's model:
 * `M`, `Q` and `C` with absolute points, each `{op, points}` with the points it names.
 */
export function pathCommands(d) {
  const counts = { M: 1, Q: 2, C: 3 };
  return [...d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)].map(([, op, args]) => {
    const numbers = args.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/g);
    if (
      !Object.hasOwn(counts, op) ||
      numbers === null ||
      numbers.length !== counts[op] * 2
    )
      throw new Error(
        `map: the lane path "${d}" holds "${op}${args}", which src/host/herdr-app/mod/views/map-state.js cannot draw; extend pathCommands() for what lanePath() in src/host/plugin-ui/map/model.ts now writes`,
      );
    const points = [];
    for (let i = 0; i < numbers.length; i += 2)
      points.push({ x: Number(numbers[i]), y: Number(numbers[i + 1]) });
    return { op, points };
  });
}

/**
 * The points along the lane `path` (commands with world points, from `pathCommands`), its curves
 * cut so no step is longer than about `PULSE_SAMPLE_PX` at the zoom `k`.
 */
export function lanePoints(path, k) {
  const points = [];
  for (const { op, points: given } of path) {
    if (op === "M") {
      points.push(given[0]);
      continue;
    }
    const start = points.at(-1);
    if (start === undefined)
      throw new Error(
        `map: a lane path starts with "${op}" instead of "M"; a bug in pathCommands() of src/host/herdr-app/mod/views/map-state.js, report it`,
      );
    const hull = [start, ...given];
    let reach = 0;
    for (let i = 1; i < hull.length; i += 1)
      reach += Math.hypot(hull[i].x - hull[i - 1].x, hull[i].y - hull[i - 1].y);
    const steps = Math.max(4, Math.ceil((reach * k) / PULSE_SAMPLE_PX));
    for (let i = 1; i <= steps; i += 1)
      points.push(bezierPoint(hull, i / steps));
  }
  return points;
}

/** The point at `s` (0 to 1) of the Bézier curve with the control points `hull`, by de Casteljau. */
function bezierPoint(hull, s) {
  let row = hull;
  while (row.length > 1)
    row = row.slice(1).map((p, i) => ({
      x: row[i].x + (p.x - row[i].x) * s,
      y: row[i].y + (p.y - row[i].y) * s,
    }));
  return row[0];
}

/**
 * The map's state. `work` is a `work.list` answer of kind "content"; the field of the level
 * shown is `field`, or `problem` says why the work items cannot draw it. `clock()` tells the
 * time in ms that the motion runs on: the glide of the stars, the camera's ride, pulse, waves and
 * glints.
 */
export class MapState {
  constructor(model, size, clock) {
    this.model = model;
    this.size = size;
    this.clock = clock;
    /** The switches "Horizontal" and "Motion" of the map's head. */
    this.horizontal = false;
    this.motion = true;
    /** The pulse of the map's settings, which pulse, waves and glints follow. */
    this.pulse = model.DEFAULT_PULSE;
    /** When the motion began: pulse, waves and glints run on one clock from here. */
    this.origin = clock();
    /** The camera's ride under way: the view it started from and when; null while none runs. */
    this.ride = null;
    /** The lanes of the field drawn with world points, and their pulse tracks at a zoom; null until asked. */
    this.routes = null;
    this.tracks = null;
    /** The points of the level drawn last, by level, which a glide starts from; null before the first. */
    this.shown = null;
    /** The glide under way: where each star started, the stars that fade in, when it began; null while none runs. */
    this.glide = null;
    /** The time of the frame painted, from `tick()`. */
    this.now = clock();
    /** The level shown: an epic's or feature's id, null for the project. */
    this.level = null;
    /** The star whose node panel is open; null while none is. */
    this.selected = null;
    /** The star the keyboard stands on; null in a field without stars. */
    this.stop = null;
    /** The star under the pointer; null while the pointer is on none. */
    this.hovered = null;
    /** The view of each level the user moved, by level ("" for the project). */
    this.moved = new Map();
    this.live = null;
    this.sessions = null;
    this.press = null;
    this.pressMoved = false;
  }

  /** Takes the project's work items and draws the level shown, or the nearest that still stands. */
  setWork(work) {
    this.work = work;
    this.level = this.model.standingLevel(work.items, this.level);
    this.draw();
  }

  /**
   * Takes the answers of `work.live` and `sessions.list`: an answer, or
   * `{kind: "failed", cause}` when the request failed.
   */
  setLive(live, sessions) {
    this.live = live;
    this.sessions = sessions;
  }

  draw() {
    const { model, work } = this;
    try {
      this.field = model.buildField(
        work.items,
        this.level,
        work.project,
        work.todos,
      );
      this.problem = null;
    } catch (error) {
      if (!(error instanceof model.MapDataError)) throw error;
      this.field = null;
      this.problem = error.problem;
      return;
    }
    const before = this.shownPoints();
    const drawn = model.layout(this.field, this.horizontal);
    this.routes = null;
    this.points = drawn.points;
    this.glide = this.glideFrom(before);
    this.shown = { level: this.level, points: drawn.points };
    this.via = drawn.via;
    this.extent = model.bounds([
      ...drawn.points.values(),
      ...[...drawn.via.values()].flat(),
    ]);
    this.starPoints = new Map(
      this.field.stars.map((star) => [star.id, this.pointOf(star.id)]),
    );
    if (this.selectable(this.selected) === undefined) this.selected = null;
    if (this.stop === null || !this.starPoints.has(this.stop)) {
      const stars = this.field.stars;
      const first =
        stars.find((star) => star.state === "free" && !star.guest) ?? stars[0];
      this.stop = first === undefined ? null : first.id;
    }
  }

  // --- switches and glide ---

  /** The switches as the map's settings name them. */
  switches() {
    return { horizontal: this.horizontal, motion: this.motion };
  }

  /** Takes the stored switches; a changed layout shows at once, at its rest position. */
  setSwitches({ horizontal, motion }) {
    this.motion = motion;
    if (!motion) this.stopMotion();
    if (horizontal === this.horizontal) return;
    this.horizontal = horizontal;
    this.moved.clear();
    this.ride = null;
    this.shown = null;
    if (this.work !== undefined) this.draw();
  }

  /** Turns "Horizontal": the field lays out the other way, and with "Motion" on every star glides there. */
  turnHorizontal() {
    this.horizontal = !this.horizontal;
    // Every view the user moved belongs to the other layout, as in the HTML map's `relayout`.
    this.moved.clear();
    this.ride = null;
    this.draw();
  }

  /** Turns "Motion"; off, a glide or ride under way ends at its targets. */
  turnMotion() {
    this.motion = !this.motion;
    if (!this.motion) this.stopMotion();
  }

  stopMotion() {
    this.glide = null;
    this.ride = null;
  }

  /** Takes the pulse of the map's settings. */
  setPulse(pulse) {
    this.pulse = pulse;
  }

  /**
   * Takes the time of the next frame; whether another frame is due: a glide or ride still runs,
   * or pulse, waves and glints move.
   */
  tick() {
    this.now = this.clock();
    const { model } = this;
    if (this.glide !== null && this.now - this.glide.start >= model.GLIDE.ms)
      this.glide = null;
    if (this.ride !== null && this.now - this.ride.start >= model.RIDE.ms)
      this.ride = null;
    return this.glide !== null || this.ride !== null || this.pulsing();
  }

  /** Where the stars of the level drawn last stand now, mid-glide included; null for another level. */
  shownPoints() {
    const shown = this.shown;
    if (shown === null || shown.level !== this.level) return null;
    return new Map(
      [...shown.points.keys()].map((id) => [id, this.worldPoint(id)]),
    );
  }

  /**
   * The glide from `before` to the points just laid out, as the HTML map's `glide`: with
   * "Motion" on, within one level, once a star moved; a star new to the field fades in.
   */
  glideFrom(before) {
    if (!this.motion || before === null) return null;
    if (this.model.movedIds(before, this.points).length === 0) return null;
    this.now = this.clock();
    return {
      from: before,
      fresh: new Set([...this.points.keys()].filter((id) => !before.has(id))),
      start: this.now,
    };
  }

  /** The ms since the glide under way began. */
  glided() {
    return this.now - this.glide.start;
  }

  /** The world point of the star `id` or `GOAL` in the frame painted. */
  worldPoint(id) {
    const to = this.pointOf(id);
    const from = this.glide?.from.get(id);
    return from === undefined
      ? to
      : this.model.glidePoint(from, to, this.glided());
  }

  /** Where the star `id` or `GOAL` lies in the field's box in the frame painted. */
  placed(id) {
    return this.screen(this.worldPoint(id));
  }

  /** The opacity of the star `id` in the frame painted: a star new to the field fades in. */
  fade(id) {
    return this.glide?.fresh.has(id) === true
      ? this.model.glideShare(this.glided())
      : 1;
  }

  /** The opacity of the lanes in the frame painted: hidden early in a glide, then fading in. */
  behind() {
    return this.glide === null ? 1 : this.model.behindOpacity(this.glided());
  }

  /** The world point of a star of the field drawn, or of `GOAL`. */
  pointOf(id) {
    const point = this.points.get(id);
    if (point === undefined)
      throw new Error(
        `map: layout() placed no point for ${id}; a bug in src/host/plugin-ui/map/model.ts, report it`,
      );
    return point;
  }

  // --- pulse, waves and glints ---

  /** The seconds since the motion began, in the frame painted. */
  seconds() {
    return (this.now - this.origin) / 1000;
  }

  /** Whether pulse, waves or glints move in the field drawn: "Motion" is on and a lane, free star, closed star or reached goal is there. */
  pulsing() {
    const field = this.field;
    if (!this.motion || field === null || field === undefined) return false;
    return (
      field.reached ||
      this.via.size > 0 ||
      field.stars.some(
        (star) =>
          star.state === "closed" || (star.state === "free" && !star.guest),
      )
    );
  }

  /**
   * The pulse in the frame painted, in the field's box, as runs `{light, points}` along each open
   * lane and round the ring (`look.ring` px) of each waiting star an open lane reaches. Each path is
   * cut into steps of `look.period` px from its start, so a run starts on a dash of a pattern that
   * long; a run joins the steps of one brightness, `light` rounded to `look.levels` levels above 0
   * and faded with the lanes in a glide. Dark steps are left out. Nothing with "Motion" off.
   */
  litPulse(look) {
    if (!this.motion || this.field === null) return { lanes: [], rings: [] };
    const { model, field } = this;
    const fade = this.behind();
    const seconds = this.seconds();
    const level = (p) =>
      Math.round(
        model.pulseLight(p, this.horizontal, seconds, this.pulse) *
          fade *
          look.levels,
      );
    const v = this.view();
    const toBox = (p) => ({ x: p.x * v.k + v.x, y: p.y * v.k + v.y });
    const lanes = this.pulseTracks(v.k, look.period).map((track) =>
      litRuns(track, level, look.levels, toBox),
    );
    const steps = Math.max(
      3,
      Math.round((2 * Math.PI * look.ring) / look.period),
    );
    const rings = field.stars
      .filter(
        (star) =>
          star.state === "blocked" &&
          !star.guest &&
          model.arriving(field, star.id),
      )
      .map((star) => {
        const centre = this.worldPoint(star.id);
        const round = Array.from({ length: steps + 1 }, (_, i) => {
          const angle = (2 * Math.PI * i) / steps;
          return {
            x: centre.x + (Math.cos(angle) * look.ring) / v.k,
            y: centre.y + (Math.sin(angle) * look.ring) / v.k,
          };
        });
        return litRuns(round, level, look.levels, toBox);
      });
    return { lanes, rings };
  }

  /**
   * The open lanes as world points `period` px apart at the zoom `k`, measured along each lane
   * from its start; kept while the field drawn and the zoom stay, as a frame needs them anew only then.
   */
  pulseTracks(k, period) {
    const routes = this.laneRoutes();
    const kept = this.tracks;
    if (kept?.routes === routes && kept.k === k && kept.period === period)
      return kept.lanes;
    const lanes = routes.map((lane) =>
      evenPoints(lanePoints(lane.path, k), period / k),
    );
    this.tracks = { routes, k, period, lanes };
    return lanes;
  }

  /**
   * The waves in the frame painted, as the HTML map's `waveNode` and `goalNode` send them: each
   * `{id, kind, at, scale, opacity}`, `kind` "star", "bug", "goal" (an open lane arrives) or
   * "reached" (two, half a period apart), `at` its centre in the field's box, `scale` its radius
   * as a multiple of where it starts. Nothing with "Motion" off.
   */
  waves() {
    if (!this.motion || this.field === null) return [];
    const { model, field } = this;
    const { GOAL } = model;
    const fade = this.behind();
    const seconds = this.seconds();
    const wave = (id, kind, shift = 0) => {
      const share = model.beatShare(
        this.pointOf(id),
        this.horizontal,
        seconds,
        this.pulse,
        shift,
      );
      const { scale, opacity } = model.waveAt(share);
      return {
        id,
        kind,
        at: this.placed(id),
        scale,
        opacity: opacity * fade * this.fade(id),
      };
    };
    const reached = field.reached
      ? [0, model.pulsePeriod(this.pulse) / 2].map((shift) =>
          wave(GOAL, "reached", shift),
        )
      : [];
    const goal = model.arriving(field, GOAL) ? [wave(GOAL, "goal")] : [];
    const stars = field.stars
      .filter((star) => star.state === "free" && !star.guest)
      .map((star) => wave(star.id, star.bug ? "bug" : "star"));
    return [...reached, ...goal, ...stars];
  }

  /**
   * The glint of the closed star `star` in the frame painted, `{scale, lit}` as `glintAt` of the
   * HTML map's model; null for any other star and with "Motion" off.
   */
  glint(star) {
    if (!this.motion || star.state !== "closed") return null;
    const { model } = this;
    return model.glintAt(
      model.beatShare(
        this.pointOf(star.id),
        this.horizontal,
        this.seconds(),
        this.pulse,
      ),
    );
  }

  // --- camera ---

  /** The view of the level shown: where the user moved it, else the rest position; mid-ride on the way there. */
  view() {
    const target = this.moved.get(this.level ?? "") ?? this.rest();
    return this.ride === null
      ? target
      : this.model.rideView(this.ride.from, target, this.now - this.ride.start);
  }

  /** With "Motion" on, the camera rides from `from` to the view of the level shown. */
  rideFrom(from) {
    if (!this.motion) return;
    this.now = this.clock();
    this.ride = { from, start: this.now };
  }

  rest() {
    return fitField(this.model, this.extent, this.size);
  }

  /** Where the world point `p` lies in the field's box. */
  screen(p) {
    const v = this.view();
    return { x: p.x * v.k + v.x, y: p.y * v.k + v.y };
  }

  /**
   * The lanes of the field drawn, in the field's box: `path` the commands of each, `next` whether
   * its blocker is next work, which the map marks in the accent. A closed star's lanes are not drawn.
   */
  lanes() {
    return this.laneRoutes().map(({ next, path }) => ({
      next,
      path: path.map(({ op, points }) => ({
        op,
        points: points.map((p) => this.screen(p)),
      })),
    }));
  }

  /**
   * The lanes of the field drawn as `lanes()`, with world points: the open lanes, which the pulse
   * runs along. Kept until the field is drawn anew.
   */
  laneRoutes() {
    if (this.routes === null) this.routes = this.routesOfField();
    return this.routes;
  }

  routesOfField() {
    const { model, field, horizontal } = this;
    return field.edges.flatMap((edge, index) => {
      const via = this.via.get(model.laneKey(edge));
      if (via === undefined) return [];
      const route = [this.pointOf(edge.from), ...via];
      const d =
        edge.to === model.GOAL
          ? model.goalLanePath(route, this.pointOf(model.GOAL), horizontal)
          : model.lanePath(
              [...route, this.pointOf(edge.to)],
              index,
              horizontal,
            );
      const blocker = field.stars.find((star) => star.id === edge.from);
      if (blocker === undefined)
        throw new Error(
          `map: lane from ${edge.from} has no star in the field; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`,
        );
      return [{ next: blocker.state === "free", path: pathCommands(d) }];
    });
  }

  /** Whether the star carries its label: every open one; a closed one while it is lifted. */
  labelled(star) {
    return star.state !== "closed" || this.lifted(star.id);
  }

  /** The pointer entered (`on`) or left the star `id`. */
  hover(id, on) {
    if (on) this.hovered = id;
    else if (this.hovered === id) this.hovered = null;
  }

  /**
   * Whether the star `id` shows itself in full, as the HTML map's star under
   * `:is(:hover,:focus-visible,.k-sel)`: the pointer, the keyboard or the node panel is on it.
   */
  lifted(id) {
    return this.hovered === id || this.stop === id || this.selected === id;
  }

  /**
   * What the star's label shows in the texts `words`: `label`, the full title while the star is
   * lifted and the shortened one at rest (a guest's id either way); `detail`, the line below it,
   * on a door always and on any other star while lifted, else empty; `lifted` itself.
   */
  caption(star, words) {
    const { label, detail } = this.model.starCaption(star, words);
    const lifted = this.lifted(star.id);
    return {
      label: lifted && !star.guest ? star.title : label,
      detail: lifted || star.ring !== null ? detail : [],
      lifted,
    };
  }

  /**
   * How wide a label may be in the pane's px: the room between the two nearest open stars of one
   * row, within `LABEL_WIDTH`, so neighbours' labels do not overlap where the zoom allows.
   */
  labelWidth() {
    const k = this.view().k;
    const points = this.field.stars
      .filter((star) => star.state !== "closed")
      .map((star) => this.pointOf(star.id));
    let nearest = Infinity;
    for (const [i, a] of points.entries())
      for (const b of points.slice(i + 1))
        if (Math.abs(a.y - b.y) < ROW_NEAR)
          nearest = Math.min(nearest, Math.abs(a.x - b.x));
    return Math.min(
      LABEL_WIDTH.max,
      Math.max(LABEL_WIDTH.min, nearest * k - LABEL_SPACE),
    );
  }

  /** The field's box measured `width` x `height`. */
  resize(width, height) {
    this.size = { width, height };
  }

  pan(dx, dy) {
    const v = this.view();
    this.keep({ ...v, x: v.x + dx, y: v.y + dy });
  }

  /** Zooms by `factor` around the box point (px, py), by default its middle. */
  zoom(factor, px = this.size.width / 2, py = this.size.height / 2) {
    const now = this.view();
    const next = this.model.zoomAt(now, factor, px, py);
    // Below the smallest zoom, as a rest position may be, zoomAt's clamp would zoom in on "zoom out".
    if ((next.k - now.k) * (factor - 1) < 0) return;
    this.keep(next);
  }

  /** The wheel scrolled `dy` pixels at the box point `at`: up zooms in. */
  wheel(dy, at) {
    this.zoom(Math.exp(-dy * WHEEL_ZOOM), at.x, at.y);
  }

  /** Returns the level to its rest position, riding there. */
  home() {
    const from = this.view();
    this.moved.delete(this.level ?? "");
    this.rideFrom(from);
  }

  /** Keeps `view` for the level shown, where the user moved it; a ride under way ends. */
  keep(view) {
    this.ride = null;
    this.moved.set(this.level ?? "", view);
  }

  /** Brings the star `id` into sight, moving the camera only as far as needed. */
  follow(id) {
    const now = this.view();
    const next = this.model.reveal(
      now,
      this.pointOf(id),
      this.size.width,
      this.size.height,
      FOLLOW_MARGIN,
    );
    if (next === now) return;
    this.keep(next);
    this.rideFrom(now);
  }

  // --- pointer ---

  /** A press of the left button at the window point `at`. */
  pressAt(at) {
    this.press = at;
    this.pressMoved = false;
  }

  /** The pointer moved to `at` with the button held: past `DRAG_PX` it pans. */
  dragTo(at) {
    const last = this.press;
    if (last === null) return;
    if (!this.pressMoved && Math.hypot(at.x - last.x, at.y - last.y) < DRAG_PX)
      return;
    this.pressMoved = true;
    this.press = at;
    this.pan(at.x - last.x, at.y - last.y);
  }

  release() {
    this.press = null;
  }

  /** Whether the last press panned, so its release is no click. */
  dragged() {
    return this.pressMoved;
  }

  // --- stars ---

  /** An arrow key: the keyboard steps to the next star that way and the camera follows. */
  step(arrow) {
    if (this.stop === null) return false;
    const next = this.model.stepTo(this.starPoints, this.stop, ARROWS[arrow]);
    if (next === null) return false;
    this.stop = next;
    this.follow(next);
    return true;
  }

  /**
   * A click, Enter or Space on the star `id`: a guest jumps to its own level, a door opens its
   * level, any other star opens its node panel.
   */
  activate(id) {
    const star = this.field.stars.find((s) => s.id === id);
    if (star === undefined) return;
    this.stop = id;
    if (star.guest) this.go(this.itemOf(id)?.parent ?? null);
    else if (star.ring !== null) this.go(id);
    else this.select(id);
  }

  select(id) {
    this.selected = id;
    if (id !== null) this.follow(id);
  }

  /** Esc: closes the node panel, else climbs a level; false on the project level with none open. */
  back() {
    if (this.selected !== null) this.selected = null;
    else if (this.level !== null) this.go(this.parentOf(this.level));
    else return false;
    return true;
  }

  /** Shows the level `next`; up a level the keyboard stands on the door it came out of. */
  go(next) {
    const from = this.field === null ? null : this.view();
    const before = this.level;
    const door =
      before === null
        ? null
        : this.model.childOn(this.work.items, next, before);
    this.level = next;
    this.selected = null;
    if (door !== null) this.stop = door;
    this.draw();
    if (from !== null && this.field !== null) this.rideFrom(from);
  }

  parentOf(level) {
    const above = this.model.levelChain(this.work.items, level).at(-2);
    if (above === undefined)
      throw new Error(
        `map: level ${level} has no level above it; a bug in levelChain() of src/host/plugin-ui/map/model.ts, report it`,
      );
    return above;
  }

  itemOf(id) {
    return this.work.items.find((item) => item.id === id);
  }

  /** The levels from the project down to the one shown, each with its label. */
  crumbs() {
    return this.model.levelChain(this.work.items, this.level).map((level) => ({
      level,
      label: level === null ? this.work.project : this.knownItem(level).title,
    }));
  }

  knownItem(id) {
    const item = this.itemOf(id);
    if (item === undefined)
      throw new Error(
        `map: ${id} is missing from the work items; a bug in src/host/herdr-app/mod/views/map-state.js, report it`,
      );
    return item;
  }

  /** The star with an open node panel and its work item; null while none is open. */
  node() {
    const star = this.selectable(this.selected);
    if (star === undefined) return null;
    return { star, item: this.knownItem(star.id), badge: this.badge(star.id) };
  }

  selectable(id) {
    return this.field?.stars.find(
      (s) => s.id === id && !s.guest && s.ring === null,
    );
  }

  // --- who works where ---

  inputs() {
    return this.model.liveInputs(
      this.live,
      this.sessions,
      this.model.starIdsOf(this.work.items),
    );
  }

  /** The agent at work on the star `id`, null when none is. */
  badge(id) {
    return this.model.badgeOf(this.inputs(), id);
  }

  /** The kinds of the agents at work below the door `id`. */
  under(id) {
    return this.model.agentsUnder(this.inputs(), id);
  }

  /**
   * The list "Agents": loading before the first answer, the error of its part, or the agents at
   * no star; `workersFailure` says why the workers of runs are missing, null while they are not.
   */
  agents() {
    const answer = this.live;
    if (answer === null)
      return { shown: { kind: "loading" }, workersFailure: null };
    if (answer.kind === "failed")
      return {
        shown: { kind: "error", cause: answer.cause },
        workersFailure: null,
      };
    if (answer.kind === "no-workspace")
      return {
        shown: { kind: "error", cause: answer.problem.kind },
        workersFailure: null,
      };
    const workersFailure =
      answer.workers.kind === "error" ? answer.workers.cause : null;
    if (answer.agents.kind === "error")
      return {
        shown: { kind: "error", cause: answer.agents.cause },
        workersFailure,
      };
    return {
      shown: {
        kind: "agents",
        agents: this.model.unlinkedAgents(this.inputs()),
      },
      workersFailure,
    };
  }

  /** The agent of the list "Agents" at `position` (1 for the first) with a terminal; null when there is none. */
  agentAt(position) {
    const { shown } = this.agents();
    if (shown.kind !== "agents") return null;
    const agent = shown.agents[position - 1];
    return agent === undefined || agent.terminal === null ? null : agent;
  }

  /**
   * Why a badge may sit wrong: the single sessions unread, else the first agent whose turn cannot
   * place it; null while neither is so.
   */
  placeFailure() {
    const sessions = this.sessions;
    if (sessions?.kind === "error" || sessions?.kind === "failed")
      return { kind: "sessions", cause: sessions.cause };
    const lost = this.model.focusFailure(this.inputs().agents);
    return lost === null ? null : { kind: "focus", ...lost };
  }
}

/** The points of the polyline `points` `step` apart along it, from its first to its last. */
function evenPoints(points, step) {
  const even = [points[0]];
  let left = step;
  for (let i = 1; i < points.length; i += 1) {
    let a = points[i - 1];
    const b = points[i];
    let length = Math.hypot(b.x - a.x, b.y - a.y);
    while (length >= left) {
      const share = left / length;
      a = { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
      even.push(a);
      length -= left;
      left = step;
    }
    left -= length;
  }
  const last = points.at(-1);
  if (even.at(-1) !== last && left < step) even.push(last);
  return even;
}

/**
 * The runs `{light, points}` of the polyline `world` whose steps `level` (of a world point, 0 to
 * `levels`) lights, each at the level of its steps' middles as a share of `levels`; `toBox` places
 * the points in the field's box.
 */
function litRuns(world, level, levels, toBox) {
  const runs = [];
  let run = null;
  for (let i = 1; i < world.length; i += 1) {
    const a = world[i - 1];
    const b = world[i];
    const lit = level({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    if (lit <= 0) {
      run = null;
      continue;
    }
    if (run === null || run.level !== lit) {
      run = { level: lit, points: [toBox(a)] };
      runs.push(run);
    }
    run.points.push(toBox(b));
  }
  return runs.map(({ level: lit, points }) => ({
    light: lit / levels,
    points,
  }));
}
