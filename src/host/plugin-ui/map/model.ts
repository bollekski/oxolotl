// The logic of the map (map.ts) without DOM: the field of one level from the work items of
// work.contract, and its geometry: bands, scatter, lanes, fit, zoom and pulse.
import {
  type Delivery,
  directBlockersOf,
  type ItemStatus,
  type TodoStatus,
} from "../../../logic/work.contract/index.ts";
import type { Pulse } from "../../ui-facade.contract/index.ts";

/** A view of the editor: the map, or the list tree beside it. */
export type Page = "map" | "list";

/** The tab width from which the editor opens on the map: the node panel's 320 px and as much field. */
export const MAP_MIN_WIDTH = 640;

/** The page the editor starts on: the map needs `MAP_MIN_WIDTH`, below it the list. */
export function startPage(page: Page, width: number): Page {
  return page === "map" && width < MAP_MIN_WIDTH ? "list" : page;
}

type MapProblem =
  | { kind: "missingLevel"; level: string }
  | { kind: "invalidLevel"; level: string; type: ItemStatus["type"] }
  | { kind: "unknownBlocker"; item: string; blocker: string };

/** A field the work items cannot draw; the map shows the problem in the user's language. */
export class MapDataError extends Error {
  readonly problem: MapProblem;

  constructor(problem: MapProblem) {
    super(
      problem.kind === "unknownBlocker"
        ? `${problem.item} names ${problem.blocker}`
        : problem.level,
    );
    this.problem = problem;
  }
}

/** `value`, which the model's own bookkeeping guarantees for `key`; throws naming it when it is missing. */
function known<T>(value: T | undefined, key: string): T {
  if (value === undefined)
    throw new Error(
      `map: nothing kept for ${key}; a bug in src/host/plugin-ui/map/model.ts, report it`,
    );
  return value;
}

/** The entry `i` of `list`, which the caller's loop keeps in range. */
const at = <T>(list: readonly T[], i: number): T =>
  known(list[i], `index ${i}`);

/** The types the map shows as stars of a level. Todos can appear as guests. */
const MAP_TYPES: readonly string[] = ["epic", "feature", "story", "bug"];

const onMap = (item: ItemStatus) => MAP_TYPES.includes(item.type);

/** The ids of every item that is a star on one of the map's levels. */
export const starIdsOf = (items: ItemStatus[]) =>
  items.filter(onMap).map((item) => item.id);

/**
 * `closed` (delivered or wontfix; a container once every unit below is), `free`
 * (nothing open before it) or `blocked` (docs/domain-model.md, "Derived dimensions").
 */
export type StarState = "closed" | "free" | "blocked";

/** The ring of a door: its state and how many of the counted children are closed. */
export type Ring = { state: StarState; done: number; total: number };

export type Star = {
  id: string;
  title: string;
  type: string;
  state: StarState;
  /** An open blocker from outside the field. */
  guest: boolean;
  /** An open bug. */
  bug: boolean;
  /** It awaits its review. */
  review: boolean;
  /** How far a story or bug is; null for an epic or feature. */
  delivery: Delivery | null;
  rank: number;
  /** A door's ring over its direct children; null for a star without children and every guest. */
  ring: Ring | null;
  /** An epic's second ring over every story and bug below it; null elsewhere. */
  outer: Ring | null;
  /** The ticked and all acceptance criteria of a story or bug; null for an epic or feature. */
  progress: { done: number; total: number } | null;
};

/** The id of the goal star in `Field.edges`. */
export const GOAL = "@goal";

/**
 * A lane from an open blocker to its dependent; `to` is `GOAL` for the lane of a star no other
 * star of the field depends on through such a lane.
 */
type Edge = { from: string; to: string };

/**
 * One level of the map. `level` is the epic's or feature's id, null for the project. `done`,
 * `total` and `next` count the stars without guests and without wontfix: closed, all, free.
 */
export type Field = {
  level: string | null;
  kind: "project" | "epic" | "feature";
  title: string;
  stars: Star[];
  edges: Edge[];
  done: number;
  total: number;
  next: number;
  /** Every star of the field is closed. */
  reached: boolean;
};

const isWontfix = (item: ItemStatus) => item.disposition === "wontfix";

const isUnit = (item: ItemStatus) =>
  item.type === "story" || item.type === "bug";

/** A star that waits for its review: a story or bug that is not dropped. */
export const awaitsReviewOnMap = (item: ItemStatus) =>
  isUnit(item) && item.awaitsReview === true && !isWontfix(item);

/** The stories and bugs at or below each id, wontfix ones included. */
function unitsBelow(nodes: ItemStatus[]): Map<string, ItemStatus[]> {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const below = new Map<string, ItemStatus[]>();
  for (const unit of nodes.filter(isUnit)) {
    const seen = new Set<string>();
    let current: ItemStatus | undefined = unit;
    while (current !== undefined && !seen.has(current.id)) {
      seen.add(current.id);
      below.set(current.id, [...(below.get(current.id) ?? []), unit]);
      current = current.parent === null ? undefined : byId.get(current.parent);
    }
  }
  return below;
}

/**
 * Wontfix, or delivered (docs/domain-model.md, "Derived dimensions"): an epic or feature once
 * every story and bug `below` it is delivered or wontfix. A container without any is closed only
 * when its status says delivered.
 */
function isClosed(
  item: ItemStatus,
  below: ReadonlyMap<string, ItemStatus[]>,
): boolean {
  if (isWontfix(item)) return true;
  const units = below.get(item.id);
  if (units === undefined) return item.delivered === true;
  return units.every((unit) => isWontfix(unit) || unit.delivered === true);
}

/** A disposition that holds the item for the user: no run starts for it, so not free. */
const isHeld = (item: ItemStatus) =>
  item.disposition === "needs-triage" || item.disposition === "needs-info";

/** Builds the field of `level` (null: the project). Older workers list open todos separately. */
export function buildField(
  items: ItemStatus[],
  level: string | null,
  project: string,
  todos: readonly TodoStatus[] = [],
): Field {
  const nodes = items.filter(onMap);
  const byId = new Map(items.map((item) => [item.id, item]));
  const todosById = new Map(todos.map((todo) => [todo.id, todo]));
  const children = Map.groupBy(nodes, (node) => node.parent);
  const levelItem = level === null ? null : (byId.get(level) ?? null);
  if (level !== null && levelItem === null)
    throw new MapDataError({ kind: "missingLevel", level });
  if (
    levelItem !== null &&
    levelItem.type !== "epic" &&
    levelItem.type !== "feature"
  ) {
    throw new MapDataError({
      kind: "invalidLevel",
      level: levelItem.id,
      type: levelItem.type,
    });
  }

  /** The star of the field that holds `id`, null when `id` lies outside the level. */
  const lift = (id: string): string | null => {
    let current = byId.get(id);
    const seen = new Set<string>();
    while (current !== undefined && onMap(current) && !seen.has(current.id)) {
      if (current.parent === level) return current.id;
      seen.add(current.id);
      current = current.parent === null ? undefined : byId.get(current.parent);
    }
    return null;
  };

  const starItems = children.get(level) ?? [];
  const guests = new Map<string, ItemStatus | TodoStatus>();
  const edges: Edge[] = [];
  const keys = new Set<string>();
  const addEdge = (from: string, to: string) => {
    const key = `${from}\n${to}`;
    if (keys.has(key)) return;
    keys.add(key);
    edges.push({ from, to });
  };
  const below = unitsBelow(nodes);
  const closed = (item: ItemStatus) => isClosed(item, below);
  const closedIds = new Set(starItems.filter(closed).map((item) => item.id));
  const blockerOf = (id: string, by: string): ItemStatus | TodoStatus => {
    const blocker = byId.get(id) ?? todosById.get(id);
    if (blocker === undefined)
      throw new MapDataError({ kind: "unknownBlocker", item: by, blocker: id });
    return blocker;
  };
  const blockerStar = (blocker: ItemStatus | TodoStatus): string => {
    const { id } = blocker;
    const from = lift(id);
    if (from !== null) return from;
    guests.set(id, blocker);
    return id;
  };

  for (const node of nodes) {
    const dependent = lift(node.id);
    if (dependent === null || closedIds.has(dependent)) continue;
    const drawLanes = !closed(node);
    for (const id of directBlockersOf(node)) {
      const blocker = blockerOf(id, node.id);
      if (!drawLanes) continue;
      const from = blockerStar(blocker);
      if (from !== dependent) addEdge(from, dependent);
    }
  }
  const starIds = new Set(starItems.map((item) => item.id));
  if (levelItem !== null) {
    const roots = starItems.filter(
      (item) =>
        !closedIds.has(item.id) &&
        !edges.some((e) => e.to === item.id && starIds.has(e.from)),
    );
    for (const id of levelItem.blocked) {
      const from = blockerStar(blockerOf(id, levelItem.id));
      for (const root of roots) if (from !== root.id) addEdge(from, root.id);
    }
  }
  const between = edges.filter((e) => starIds.has(e.from));
  for (const item of starItems)
    if (!between.some((e) => e.from === item.id)) addEdge(item.id, GOAL);

  const rank = ranks(
    starItems.map((item) => item.id),
    between,
  );
  /** An epic's second ring: every story and bug below it, wontfix ones left out. */
  const unitRing = (id: string, state: StarState): Ring =>
    ringOf(below.get(id) ?? [], state);
  /** A guest has no lane into it, so its state follows from its entry alone. */
  const stateOf = (item: ItemStatus): StarState => {
    if (closedIds.has(item.id)) return "closed";
    if (item.blocked.length > 0 || isHeld(item)) return "blocked";
    return edges.some((e) => e.to === item.id && !closedIds.has(e.from))
      ? "blocked"
      : "free";
  };
  const ringOf = (list: ItemStatus[], state: StarState): Ring => {
    const kept = list.filter((item) => !isWontfix(item));
    return { state, done: kept.filter(closed).length, total: kept.length };
  };
  const rankOf = (id: string) => {
    const value = rank.get(id);
    if (value === undefined)
      throw new Error(
        `map: no rank for ${id}; a bug in ranks() of src/host/plugin-ui/map/model.ts, report it`,
      );
    return value;
  };

  const stars: Star[] = starItems.map((item) => {
    const state = stateOf(item);
    const kids = children.get(item.id) ?? [];
    const door =
      (item.type === "epic" || item.type === "feature") && kids.length > 0;
    return {
      id: item.id,
      title: item.title,
      type: item.type,
      state,
      guest: false,
      bug: item.type === "bug" && state !== "closed",
      review: awaitsReviewOnMap(item),
      delivery: item.delivery,
      rank: rankOf(item.id),
      ring: door ? ringOf(kids, state) : null,
      outer: door && item.type === "epic" ? unitRing(item.id, state) : null,
      progress:
        item.delivery === null
          ? null
          : {
              done: item.progress.criteria.ticked,
              total: item.progress.criteria.total,
            },
    };
  });
  for (const guest of guests.values()) {
    const item = "type" in guest ? guest : undefined;
    const targets = edges
      .filter((e) => e.from === guest.id)
      .map((e) => rankOf(e.to));
    stars.push({
      id: guest.id,
      title: guest.title,
      type: item?.type ?? "todo",
      state: item === undefined ? "free" : stateOf(item),
      guest: true,
      bug: item?.type === "bug",
      review: item !== undefined && awaitsReviewOnMap(item),
      delivery: item === undefined ? "open" : item.delivery,
      // A guest of a level without open stars feeds no star.
      rank: targets.length === 0 ? 0 : Math.max(0, Math.min(...targets) - 1),
      ring: null,
      outer: null,
      progress: null,
    });
  }

  const wontfix = new Set(starItems.filter(isWontfix).map((item) => item.id));
  const waypoints = stars.filter((s) => !s.guest && !wontfix.has(s.id));
  return {
    level,
    kind:
      levelItem === null ? "project" : (levelItem.type as "epic" | "feature"),
    title: levelItem === null ? project : levelItem.title,
    stars,
    edges,
    done: waypoints.filter((s) => s.state === "closed").length,
    total: waypoints.length,
    next: waypoints.filter((s) => s.state === "free").length,
    reached: stars.filter((s) => !s.guest).every((s) => s.state === "closed"),
  };
}

/** The level that stands in `items`: a vanished epic or feature gives way to its nearest ancestor, else the project. */
export function standingLevel(
  items: ItemStatus[],
  level: string | null,
): string | null {
  let at = level;
  while (at !== null) {
    const id = at;
    const found = items.find((item) => item.id === id);
    if (
      found !== undefined &&
      (found.type === "epic" || found.type === "feature")
    )
      return at;
    const cut = at.lastIndexOf("/");
    at = cut < 0 ? null : at.slice(0, cut);
  }
  return null;
}

/** The levels from the project down to `of`, the project as null; a level missing from `items` throws. */
export function levelChain(
  items: ItemStatus[],
  of: string | null,
): (string | null)[] {
  const out: (string | null)[] = [];
  let current = of;
  while (current !== null) {
    out.unshift(current);
    const item = items.find((i) => i.id === current);
    if (item === undefined)
      throw new Error(
        `map: level ${current} is missing from the items draw() kept; a bug in levelChain() of src/host/plugin-ui/map/model.ts, report it`,
      );
    current = item.parent;
  }
  return [null, ...out];
}

/** The child of `ancestor` on the way down to `id`; null when `id` does not lie below it. */
export function childOn(
  items: ItemStatus[],
  ancestor: string | null,
  id: string,
): string | null {
  const itemOf = (of: string) => items.find((i) => i.id === of);
  let current = itemOf(id);
  while (current !== undefined) {
    if (current.parent === ancestor) return current.id;
    current = current.parent === null ? undefined : itemOf(current.parent);
  }
  return null;
}

/**
 * The stories and bugs below `level`, in the order of `items`, when `level` is a cut feature;
 * null for every other level, which offers no run of its own.
 */
export function cutFeatureWork(
  items: ItemStatus[],
  level: string | null,
): string[] | null {
  if (level === null) return null;
  const feature = items.find((item) => item.id === level);
  if (feature?.type !== "feature" || feature.maturity !== "cut") return null;
  return items
    .filter(
      (item) =>
        (item.type === "story" || item.type === "bug") &&
        childOn(items, level, item.id) !== null,
    )
    .map((item) => item.id);
}

/** A star of the field in the lists of `fieldLists`. */
type MapEntry = { id: string; title: string };

/**
 * The lists of a field: `next` are the free stars, `waiting` the blocked ones; `waitsFor` names
 * each open blocker, a star by title, a guest by id, and is empty when the star waits for the user.
 */
type MapLists = {
  level: string | null;
  title: string;
  next: MapEntry[];
  waiting: (MapEntry & { waitsFor: string[] })[];
};

/**
 * The panel's lists of `field`: its free stars as "Up next", its blocked ones as "Waiting"
 * with the open blockers whose lanes reach them. Guests stay out of both lists.
 */
export function fieldLists(field: Field): MapLists {
  const byId = new Map(field.stars.map((s) => [s.id, s]));
  const own = field.stars.filter((s) => !s.guest);
  const waitsFor = (id: string) =>
    field.edges
      .filter(
        (e) =>
          e.to === id && known(byId.get(e.from), e.from).state !== "closed",
      )
      .map((e) => {
        const from = known(byId.get(e.from), e.from);
        return from.guest ? from.id : from.title;
      });
  return {
    level: field.level,
    title: field.title,
    next: own
      .filter((s) => s.state === "free")
      .map(({ id, title }) => ({ id, title })),
    waiting: own
      .filter((s) => s.state === "blocked")
      .map(({ id, title }) => ({ id, title, waitsFor: waitsFor(id) })),
  };
}

/** The longest path from the roots to each star; stars of a cycle stay on rank 0. */
function ranks(ids: string[], edges: Edge[]): Map<string, number> {
  const succ = (id: string) =>
    edges.filter((e) => e.from === id).map((e) => e.to);
  const reaches = (from: string, target: string): boolean => {
    const seen = new Set<string>();
    const stack = succ(from);
    while (stack.length > 0) {
      const id = known(stack.pop(), "the stack top");
      if (id === target) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...succ(id));
    }
    return false;
  };
  const cyclic = new Set(ids.filter((id) => reaches(id, id)));
  const rank = new Map<string, number>();
  const rankOf = (id: string): number => {
    const known = rank.get(id);
    if (known !== undefined) return known;
    const value = cyclic.has(id)
      ? 0
      : Math.max(
          0,
          ...edges.filter((e) => e.to === id).map((e) => rankOf(e.from) + 1),
        );
    rank.set(id, value);
    return value;
  };
  for (const id of ids) rankOf(id);
  return rank;
}

// --- geometry ---

export type Point = { x: number; y: number };
export type Box = { minX: number; minY: number; maxX: number; maxY: number };
/** The camera: screen = world * k + (x, y). */
export type View = { x: number; y: number; k: number };

/**
 * The grid of each layout: `band` between two ranks, `spread` between two stars of one band,
 * `rowStars` in one row of a band before it wraps, `row` between two rows of a band. The labels
 * run along x, so upright the stars of a band lie far apart and horizontal the ranks do.
 */
const GRID = {
  upright: { band: 120, spread: 170, rowStars: 5, row: 80 },
  horizontal: { band: 240, spread: 84, rowStars: 9, row: 200 },
} as const;

/** The room a lane's waypoint takes in a band, where a star takes the grid's `spread`. */
const VIA = { upright: 24, horizontal: 26 } as const;

/**
 * Places in the order of `wanted`, at least half of two neighbours' `sizes` apart, together as
 * near their wishes as the order allows (least squares). Taking each wish less the room before
 * it turns this into a rising fit, which pooling adjacent violators solves.
 */
function spaced(wanted: number[], sizes: number[]): number[] {
  const room = [0];
  for (let i = 1; i < sizes.length; i++)
    room.push(at(room, i - 1) + (at(sizes, i - 1) + at(sizes, i)) / 2);
  const blocks: { count: number; mean: number }[] = [];
  wanted.forEach((wish, i) => {
    let block = { count: 1, mean: wish - at(room, i) };
    for (
      let prev = blocks.at(-1);
      prev !== undefined && prev.mean > block.mean;
      prev = blocks.at(-1)
    ) {
      blocks.pop();
      const count = prev.count + block.count;
      block = {
        count,
        mean: (prev.mean * prev.count + block.mean * block.count) / count,
      };
    }
    blocks.push(block);
  });
  return blocks
    .flatMap((b) => Array.from({ length: b.count }, () => b.mean))
    .map((q, i) => q + at(room, i));
}
/** The largest scatter of a star within its band, both ways. */
const JITTER = 24;
export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 6;
/** The shift of an upright lane's arc, alternating by lane index. */
const ARC = 22;

/** The shift of a star within its band, the same for an id in every field: FNV-1a of the id. */
export function scatter(id: string): { along: number; across: number } {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++)
    hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193) >>> 0;
  const unit = (bits: number) => (bits / 0xffff) * 2 - 1;
  return {
    along: unit(hash & 0xffff) * JITTER,
    across: unit(hash >>> 16) * JITTER,
  };
}

const DEG = Math.PI / 180;

/**
 * The constellation of the closed stars beyond the goal: rings `first` and then `step` apart,
 * their stars `gap` apart along the arc, within `half` either side of `centre`, the direction
 * away from the lanes. Horizontal it turns up from the right, clear of the goal's label below.
 */
const ORBIT = {
  first: 66,
  step: 30,
  gap: 30,
  upright: { centre: -90 * DEG, half: 58 * DEG },
  horizontal: { centre: -34 * DEG, half: 54 * DEG },
} as const;

/** A ring of the constellation: its radius round the goal and the angles of its first and last star. */
export type Orbit = { r: number; from: number; to: number };

/** The places of `ids` around `goal` by `ORBIT`, the first id innermost, and the rings they take. */
function orbit(
  ids: string[],
  goal: Point,
  horizontal: boolean,
): { places: Map<string, Point>; rings: Orbit[] } {
  const { centre, half } = horizontal ? ORBIT.horizontal : ORBIT.upright;
  const places = new Map<string, Point>();
  const rings: Orbit[] = [];
  let next = 0;
  for (let ring = 0; next < ids.length; ring++) {
    const r = ORBIT.first + ring * ORBIT.step;
    const step = ORBIT.gap / r;
    const room = Math.floor((2 * half) / step) + 1;
    const here = ids.slice(next, next + room);
    const from = centre - ((here.length - 1) / 2) * step;
    here.forEach((id, j) => {
      const angle = from + j * step;
      places.set(id, {
        x: goal.x + r * Math.cos(angle),
        y: goal.y + r * Math.sin(angle),
      });
    });
    rings.push({ r, from, to: from + (here.length - 1) * step });
    next += here.length;
  }
  return { places, rings };
}

/** The key of a lane in `Layout.via`. */
export const laneKey = (edge: Edge) => `${edge.from}\n${edge.to}`;

/**
 * Where the map draws a field: `points` holds every star and `GOAL`, `via` the waypoints of each
 * lane it draws, by `laneKey`, empty for a lane into the neighbour band. Lanes of closed stars
 * are not drawn and have no entry. `orbits` are the rings of the closed stars round the goal.
 */
export type Layout = {
  points: Map<string, Point>;
  via: Map<string, Point[]>;
  orbits: Orbit[];
};

/** A place in a band: a star, or the waypoint of a lane that passes the band. */
type Slot = { id: string; lane: boolean; wish: number };

/**
 * The world position of every star, of `GOAL` and of the lanes' waypoints. Upright, rank 0 lies at
 * the bottom and the goal on top; horizontal, rank 0 left and the goal right. A lane that skips
 * bands passes each at a waypoint. A band orders its stars and waypoints by the mean place of
 * what leads into them, then by id, and gathers them there as closely as their room allows, so
 * lanes flow round the stars instead of through them. A band of more than `rowStars` stars wraps
 * into rows `row` apart, each placed the same way. Closed stars take no band: they gather in the
 * goal's `orbit`, and the goal follows the last band of the others.
 */
export function layout(field: Field, horizontal: boolean): Layout {
  const grid = horizontal ? GRID.horizontal : GRID.upright;
  const viaRoom = horizontal ? VIA.horizontal : VIA.upright;
  const placed = field.stars.filter((star) => star.state !== "closed");
  const top = Math.max(-1, ...placed.map((star) => star.rank));
  const rankOf = new Map<string, number>([
    ...placed.map((s): [string, number] => [s.id, s.rank]),
    [GOAL, top + 1],
  ]);
  const lanes = field.edges.filter(
    (e) => rankOf.has(e.from) && rankOf.has(e.to),
  );
  /** Where along its band each lane's last node lies, once its blocker has a place. */
  const tip = new Map<string, number>();
  const along = new Map<string, number>();
  /** The distance of each star from rank 0's band along the rank axis, before the scatter. */
  const across = new Map<string, number>();
  const raw = new Map<string, { along: number; across: number }[]>(
    lanes.map((e) => [laneKey(e), []]),
  );
  const meanOf = (values: number[]) =>
    values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
  const settle = (id: string, a: number, r: number) => {
    along.set(id, a);
    across.set(id, r);
    for (const lane of lanes) if (lane.from === id) tip.set(laneKey(lane), a);
  };
  let start = 0;
  for (let rank = 0; rank <= top; rank++) {
    const stars: Slot[] = placed
      .filter((s) => s.rank === rank)
      .map((s) => ({
        id: s.id,
        lane: false,
        wish: meanOf(
          lanes
            .filter((e) => e.to === s.id && tip.has(laneKey(e)))
            .map((e) => known(tip.get(laneKey(e)), laneKey(e))),
        ),
      }));
    const byWish = (a: Slot, b: Slot) =>
      a.wish - b.wish || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    // A long band wraps into rows of `rowStars`, each placed like a band of its own: the lanes of
    // a row in front pass the rows behind it at waypoints too. The stars with the most lanes take
    // the back rows, so the fewest lanes have rows to pass.
    const out = (s: Slot) => lanes.filter((e) => e.from === s.id).length;
    stars.sort((a, b) => out(a) - out(b) || byWish(a, b));
    const rows = Array.from(
      { length: Math.max(1, Math.ceil(stars.length / grid.rowStars)) },
      (_, r) => stars.slice(r * grid.rowStars, (r + 1) * grid.rowStars),
    );
    const rowOf = new Map(
      rows.flatMap((row, r) => row.map((s): [string, number] => [s.id, r])),
    );
    rows.forEach((row, r) => {
      const across = start + r * grid.row;
      const passes = (e: Edge) => {
        const from = known(rankOf.get(e.from), e.from);
        return (
          (from < rank ||
            (from === rank && known(rowOf.get(e.from), e.from) < r)) &&
          rank < known(rankOf.get(e.to), e.to) &&
          tip.has(laneKey(e))
        );
      };
      const passing: Slot[] = lanes.filter(passes).map((e) => ({
        id: laneKey(e),
        lane: true,
        wish: known(tip.get(laneKey(e)), laneKey(e)),
      }));
      const slots = [...row, ...passing].sort(byWish);
      const places = spaced(
        slots.map((s) => s.wish),
        slots.map((s) => (s.lane ? viaRoom : grid.spread)),
      );
      slots.forEach((slot, i) => {
        if (!slot.lane) {
          settle(slot.id, at(places, i), across);
          return;
        }
        known(raw.get(slot.id), slot.id).push({ along: at(places, i), across });
        tip.set(slot.id, at(places, i));
      });
    });
    start += grid.band + (rows.length - 1) * grid.row;
  }
  const place = (a: number, r: number): Point =>
    horizontal ? { x: r, y: a } : { x: a, y: r === 0 ? 0 : -r };
  const points = new Map<string, Point>();
  for (const star of placed) {
    const { along: da, across: dr } = scatter(star.id);
    // Horizontal the stars of a band lie close above each other: half the scatter keeps them apart.
    points.set(
      star.id,
      place(
        known(along.get(star.id), star.id) + (horizontal ? da / 2 : da),
        known(across.get(star.id), star.id) + dr,
      ),
    );
  }
  const goal = place(0, start);
  points.set(GOAL, goal);
  const closed = field.stars
    .filter((star) => star.state === "closed")
    .map((star) => star.id)
    .sort();
  const constellation = orbit(closed, goal, horizontal);
  for (const [id, p] of constellation.places) points.set(id, p);
  const via = new Map(
    [...raw].map(([key, list]): [string, Point[]] => [
      key,
      list.map((v) => place(v.along, v.across)),
    ]),
  );
  return { points, via, orbits: constellation.rings };
}

export function bounds(points: Point[]): Box {
  if (points.length === 0)
    throw new Error(
      "map: bounds of no point; every field holds the goal, so a caller of bounds() in src/host/plugin-ui/map/map.ts lost it, report it",
    );
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));

/** The largest zoom of `fit`: a small field keeps about its natural size instead of filling the tab. */
export const FIT_ZOOM = 1.6;

/** The view that shows `box` centred in `width` x `height` with `pad` on each side, zoomed in at most to `FIT_ZOOM`. */
export function fitView(
  box: Box,
  width: number,
  height: number,
  pad: number,
): View {
  const w = box.maxX - box.minX;
  const h = box.maxY - box.minY;
  const k = clampZoom(
    Math.min(
      FIT_ZOOM,
      w === 0 ? Infinity : (width - 2 * pad) / w,
      h === 0 ? Infinity : (height - 2 * pad) / h,
    ),
  );
  return {
    x: width / 2 - ((box.minX + box.maxX) / 2) * k,
    y: height / 2 - ((box.minY + box.maxY) / 2) * k,
    k,
  };
}

/** Zooms by `factor` around the screen point (px, py), which keeps its world point. */
export function zoomAt(
  view: View,
  factor: number,
  px: number,
  py: number,
): View {
  const k = clampZoom(view.k * factor);
  const s = k / view.k;
  return { x: px - (px - view.x) * s, y: py - (py - view.y) * s, k };
}

/** The arrow keys that move between stars, each with its direction on screen. */
export const STEPS = {
  ArrowRight: { x: 1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowUp: { x: 0, y: -1 },
} as const;
export type StepKey = keyof typeof STEPS;

/**
 * The point of `points` an arrow key moves to from `from`: of those that lie on the key's side,
 * the one nearest along the key's axis, each step off the axis counting twice. Null at the edge.
 */
export function stepTo(
  points: Map<string, Point>,
  from: string,
  key: StepKey,
): string | null {
  const at = points.get(from);
  if (at === undefined)
    throw new Error(
      `map: no star ${from} to step from; a bug in the arrow keys of src/host/plugin-ui/map/map.ts, report it`,
    );
  const dir = STEPS[key];
  let best: { id: string; score: number } | null = null;
  for (const [id, p] of points) {
    const ahead = (p.x - at.x) * dir.x + (p.y - at.y) * dir.y;
    if (id === from || ahead <= 0) continue;
    const score =
      ahead + 2 * Math.abs((p.x - at.x) * dir.y - (p.y - at.y) * dir.x);
    if (best === null || score < best.score) best = { id, score };
  }
  return best?.id ?? null;
}

/** `view`, shifted just enough that the world point `p` lies `margin` inside `width` x `height`; unchanged where it does. */
export function reveal(
  view: View,
  p: Point,
  width: number,
  height: number,
  margin: number,
): View {
  const shift = (at: number, size: number) =>
    at < margin ? margin - at : at > size - margin ? size - margin - at : 0;
  const dx = shift(p.x * view.k + view.x, width);
  const dy = shift(p.y * view.k + view.y, height);
  return dx === 0 && dy === 0
    ? view
    : { x: view.x + dx, y: view.y + dy, k: view.k };
}

/** A panel over the field's top right corner, `width` x `height` px, and the screen height `y` of a star. */
type Cover = { width: number; height: number; y: number };

/**
 * The width of the field where a star at `cover.y` must lie to stay in sight: left of the panel
 * while the star's row runs under it, else the whole `width`, also when what is left of the panel
 * cannot hold a star `margin` inside it.
 */
export function sightWidth(
  width: number,
  cover: Cover,
  margin: number,
): number {
  const left = width - cover.width;
  return cover.y > cover.height + margin || left < 2 * margin ? width : left;
}

/** The view that puts the world point `p` in the middle of `width` x `height` at zoom `k`. */
export function centreOn(
  p: Point,
  width: number,
  height: number,
  k: number,
): View {
  const z = clampZoom(k);
  return { x: width / 2 - p.x * z, y: height / 2 - p.y * z, k: z };
}

/**
 * A cubic from `a` to `b` that leaves and arrives along the rank axis, both control points half way
 * along it; a chain of them through waypoints flows on without a kink.
 */
function bend(a: Point, b: Point, horizontal: boolean): string {
  if (horizontal) {
    const mx = (a.x + b.x) / 2;
    return `C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`;
  }
  const my = (a.y + b.y) / 2;
  return `C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`;
}

/** `M` at the first point of `route` and a `bend` to each further one. */
function chain(route: Point[], horizontal: boolean): string {
  const [first] = route;
  if (first === undefined)
    throw new Error(
      "map: a lane without points; a caller of lanePath() or goalLanePath() in src/host/plugin-ui/map/map.ts lost its blocker, report it",
    );
  return [
    `M${first.x},${first.y}`,
    ...route.slice(1).map((p, i) => bend(at(route, i), p, horizontal)),
  ].join(" ");
}

/**
 * The lane along `route`: its blocker, its waypoints, its dependent. Horizontal, and through
 * waypoints either way, a chain of `bend`s; upright between neighbour bands a quadratic arc, its
 * control point shifted ±22 across the lane, alternating by `index`.
 */
export function lanePath(
  route: Point[],
  index: number,
  horizontal: boolean,
): string {
  if (horizontal || route.length !== 2) return chain(route, horizontal);
  const [a, b] = route as [Point, Point];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const off = (index % 2 === 1 ? 1 : -1) * ARC;
  const cx = (a.x + b.x) / 2 - (dy / len) * off;
  const cy = (a.y + b.y) / 2 + (dx / len) * off;
  return `M${a.x},${a.y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${b.x},${b.y}`;
}

/** How far from the goal's centre the lanes meet it: on its rim, inside its halo. */
export const GOAL_PORT = 30;
/** A lane meets the goal this many times as far round its rim as its blocker lies off the axis, at most `PORT_MAX` either way. */
const PORT_SPREAD = 1.6;
const PORT_MAX = 62 * DEG;

/**
 * The lane along `route`, its blocker and its waypoints, into the goal at `goal`. From the last of
 * them it meets the rim at `GOAL_PORT`, on the side facing that point and spread wider than it
 * lies off the axis, and arrives straight at the centre, so the lanes reach the goal like rays
 * instead of crowding into one point. That last cubic leaves along the rank axis, to the right
 * horizontal and upwards upright, as the `chain` before it does.
 */
export function goalLanePath(
  route: Point[],
  goal: Point,
  horizontal: boolean,
): string {
  const before = chain(route, horizontal);
  const a = at(route, route.length - 1);
  const centre = horizontal ? Math.PI : Math.PI / 2;
  let off = Math.atan2(a.y - goal.y, a.x - goal.x) - centre;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  const angle =
    centre + Math.max(-PORT_MAX, Math.min(PORT_MAX, off * PORT_SPREAD));
  const out = { x: Math.cos(angle), y: Math.sin(angle) };
  const end = { x: goal.x + GOAL_PORT * out.x, y: goal.y + GOAL_PORT * out.y };
  const reach = Math.max(24, (horizontal ? end.x - a.x : a.y - end.y) / 2);
  const c1 = horizontal
    ? { x: a.x + reach, y: a.y }
    : { x: a.x, y: a.y - reach };
  const c2 = { x: end.x + reach * out.x, y: end.y + reach * out.y };
  const n = (v: number) => v.toFixed(1);
  return `${before} C${n(c1.x)},${n(c1.y)} ${n(c2.x)},${n(c2.y)} ${n(end.x)},${n(end.y)}`;
}

// --- labels ---

/** A label the map would draw: its star and the box its text covers, in world pixels. */
type LabelCandidate = { id: string; box: Box };

/** The labels to draw from `candidates`, in order of rank: one that overlaps a label kept before it stays hidden. */
export function pickLabels(candidates: LabelCandidate[]): Set<string> {
  const kept: Box[] = [];
  const shown = new Set<string>();
  for (const { id, box } of candidates) {
    if (
      kept.some(
        (k) =>
          box.minX < k.maxX &&
          k.minX < box.maxX &&
          box.minY < k.maxY &&
          k.minY < box.maxY,
      )
    )
      continue;
    kept.push(box);
    shown.add(id);
  }
  return shown;
}

// --- pulse ---

export {
  DEFAULT_PULSE,
  PULSE_KEYS,
  PULSE_LIMITS,
  pulseFault,
} from "../../ui-facade.contract/index.ts";

/** Seconds between two pulses passing one point; every wave repeats with it. */
export const pulsePeriod = (pulse: Pulse) => pulse.gap / pulse.speed;

const wrap = (value: number, by: number) => ((value % by) + by) % by;

/**
 * Where on the timeline a head lies `t` seconds into a period, in [0, gap): src/host/plugin-ui/map/map.ts moves the
 * mask's heads from 0 by `speed`. The timeline rises upright and runs to the right horizontal.
 */
export function pulseHead(t: number, pulse: Pulse): number {
  return wrap(t * pulse.speed, pulse.gap);
}

/** The second within a period at which a head reaches `p`: the start of its wave. */
export function pulseStart(
  p: Point,
  horizontal: boolean,
  pulse: Pulse,
): number {
  return wrap((horizontal ? p.x : -p.y) / pulse.speed, pulsePeriod(pulse));
}

/** A lane is open, dashed and pulsing, while its blocker is not closed. */
export function isOpen(field: Field, edge: Edge): boolean {
  const from = field.stars.find((star) => star.id === edge.from);
  if (from === undefined)
    throw new Error(
      `map: lane from ${edge.from} has no star in the field of ${field.level ?? "the project"}; a bug in buildField() of src/host/plugin-ui/map/model.ts, report it`,
    );
  return from.state !== "closed";
}

/** An open lane arrives at the star `id` or at `GOAL`: a waiting star pulses then, the goal sends a wave. */
export function arriving(field: Field, id: string): boolean {
  return field.edges.some((edge) => edge.to === id && isOpen(field, edge));
}

// --- node panel ---

/** What the star `id` frees: itself and every star its lanes lead to, the goal included. The node panel dims the rest. */
export function unlocks(field: Field, id: string): Set<string> {
  const lit = new Set<string>();
  const walk = (at: string) => {
    if (lit.has(at)) return;
    lit.add(at);
    for (const edge of field.edges) if (edge.from === at) walk(edge.to);
  };
  walk(id);
  return lit;
}
