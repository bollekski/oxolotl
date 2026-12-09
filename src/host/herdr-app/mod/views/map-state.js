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
/** How often the map paints a frame while its stars glide: 24 a second (docs/herdr-facts.md, "Motion"). */
export const FRAME_MS = 40;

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
 * The map's state. `work` is a `work.list` answer of kind "content"; the field of the level
 * shown is `field`, or `problem` says why the work items cannot draw it. `clock()` tells the
 * time in ms that a glide of the stars runs on.
 */
export class MapState {
  constructor(model, size, clock) {
    this.model = model;
    this.size = size;
    this.clock = clock;
    /** The switches "Horizontal" and "Motion" of the map's head. */
    this.horizontal = false;
    this.motion = true;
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
    if (!motion) this.glide = null;
    if (horizontal === this.horizontal) return;
    this.horizontal = horizontal;
    this.moved.clear();
    this.shown = null;
    if (this.work !== undefined) this.draw();
  }

  /** Turns "Horizontal": the field lays out the other way, and with "Motion" on every star glides there. */
  turnHorizontal() {
    this.horizontal = !this.horizontal;
    // Every view the user moved belongs to the other layout, as in the HTML map's `relayout`.
    this.moved.clear();
    this.draw();
  }

  /** Turns "Motion"; off, a glide under way ends at its targets. */
  turnMotion() {
    this.motion = !this.motion;
    if (!this.motion) this.glide = null;
  }

  /** Takes the time of the next frame; whether a glide still runs, so another frame is due. */
  tick() {
    this.now = this.clock();
    if (
      this.glide !== null &&
      this.now - this.glide.start >= this.model.GLIDE.ms
    )
      this.glide = null;
    return this.glide !== null;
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

  // --- camera ---

  /** The view of the level shown: where the user moved it, else the rest position. */
  view() {
    return this.moved.get(this.level ?? "") ?? this.rest();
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
    const { model, field } = this;
    return field.edges.flatMap((edge, index) => {
      const via = this.via.get(model.laneKey(edge));
      if (via === undefined) return [];
      const route = [this.pointOf(edge.from), ...via];
      const d =
        edge.to === model.GOAL
          ? model.goalLanePath(route, this.pointOf(model.GOAL), false)
          : model.lanePath([...route, this.pointOf(edge.to)], index, false);
      const blocker = field.stars.find((star) => star.id === edge.from);
      if (blocker === undefined)
        throw new Error(
          `map: lane from ${edge.from} has no star in the field; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`,
        );
      return [
        {
          next: blocker.state === "free",
          path: pathCommands(d).map(({ op, points }) => ({
            op,
            points: points.map((p) => this.screen(p)),
          })),
        },
      ];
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

  /** Returns the level to its rest position. */
  home() {
    this.moved.delete(this.level ?? "");
  }

  keep(view) {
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
    if (next !== now) this.keep(next);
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
    const before = this.level;
    const door =
      before === null
        ? null
        : this.model.childOn(this.work.items, next, before);
    this.level = next;
    this.selected = null;
    if (door !== null) this.stop = door;
    this.draw();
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
