// The map's logic without DOM: what src/host/plugin-ui/map/map.ts draws from the work items.
// Harvested with its cases from the predecessor's map; an item's status there maps to delivery,
// disposition and blocked here (docs/domain-model.md, "Derived dimensions").
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  arriving,
  bounds,
  buildField as buildFieldOf,
  childOn,
  cutFeatureWork,
  DEFAULT_PULSE,
  FIT_ZOOM,
  type Field,
  fieldLists,
  fitView,
  GOAL,
  GOAL_PORT,
  goalLanePath,
  isOpen,
  laneKey,
  lanePath,
  layout,
  levelChain,
  MAP_MIN_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  pickLabels,
  pulseFault,
  pulseHead,
  pulsePeriod,
  pulseStart,
  reveal,
  scatter,
  sightWidth,
  standingLevel,
  startPage,
  stepTo,
  unlocks,
  zoomAt,
} from "../../src/host/plugin-ui/map/model.ts";
import type { Pulse } from "../../src/host/ui-facade.contract/index.ts";
import type {
  Delivery,
  Disposition,
  ItemStatus,
  WorkItemType,
} from "../../src/logic/work.contract/index.ts";

/** How a case of the predecessor wrote an item: its status, triage, blockers and criteria. */
type Over = {
  title?: string;
  status?: "todo" | "doing" | "done" | "blocked" | "wontfix";
  triage?: Disposition;
  blockedBy?: string[];
  blocked?: string[];
  done?: number;
  total?: number;
  /** The delivery of a unit beyond what `status` says, such as `built` or `unmet`. */
  delivery?: Delivery;
  /** A built unit that carries `review: required` and has no verdict. */
  review?: boolean;
};

const noUnits = (): Record<Delivery, number> => ({
  open: 0,
  built: 0,
  verified: 0,
  unmet: 0,
  accepted: 0,
});

/** A work item as work.contract derives it, before `rolledUp` sums the units below a container. */
const item = (
  id: string,
  type: WorkItemType,
  parent: string | null,
  over: Over = {},
): ItemStatus => {
  const unit = type === "story" || type === "bug";
  const wontfix = over.status === "wontfix";
  const delivery: Delivery | null = unit
    ? (over.delivery ?? (over.status === "done" ? "verified" : "open"))
    : null;
  const units = noUnits();
  if (delivery !== null && !wontfix) units[delivery] = 1;
  const blockedBy = over.blockedBy ?? [];
  return {
    id,
    type,
    title: over.title ?? `T ${id}`,
    parent,
    blockedBy,
    delivery,
    delivered:
      delivery === null
        ? null
        : delivery === "verified" ||
          delivery === "accepted" ||
          (delivery === "built" && over.review !== true),
    awaitsReview:
      delivery === null ? null : delivery === "built" && over.review === true,
    maturity: unit ? null : "cut",
    due: null,
    done: null,
    disposition: wontfix ? "wontfix" : (over.triage ?? null),
    blocked: over.blocked ?? blockedBy,
    progress: {
      units,
      criteria: { ticked: over.done ?? 0, total: over.total ?? 0 },
    },
  };
};

/** Each container's units are the sum of the units of its children, as work.contract derives them. */
function rolledUp(items: ItemStatus[]): ItemStatus[] {
  const below = (id: string): ItemStatus[] =>
    items
      .filter((i) => i.parent === id)
      .flatMap((child) => [child, ...below(child.id)]);
  return items.map((it) => {
    if (it.delivery !== null) return it;
    const units = noUnits();
    for (const unit of below(it.id))
      if (unit.delivery !== null)
        for (const [key, n] of Object.entries(unit.progress.units))
          units[key as Delivery] += n;
    return { ...it, progress: { ...it.progress, units } };
  });
}

/** `value`, which the case expects to exist; fails the case naming nothing found otherwise. */
const known = <T>(value: T | undefined | null): T => {
  if (value === undefined || value === null)
    throw new Error("expected a value, found none");
  return value;
};

const buildField = (
  items: ItemStatus[],
  level: string | null,
  project: string,
) => buildFieldOf(rolledUp(items), level, project);

const edges = (field: Field) =>
  field.edges.map((e) => `${e.from}>${e.to}`).sort();
const star = (field: Field, id: string) => {
  const found = field.stars.find((s) => s.id === id);
  if (found === undefined)
    throw new Error(
      `no star ${id} in ${field.stars.map((s) => s.id).join(", ")}`,
    );
  return found;
};

// --- field: stars, guests, lanes, ranks ---

test("buildField: stars are the direct children of the level, a bug under <id>/bugs/ sits at <id>, todos stay out", () => {
  const items = [
    item("e", "epic", null),
    item("e/f", "feature", "e"),
    item("e/f/010", "story", "e/f"),
    item("e/f/bugs/b", "bug", "e/f"),
    item("s", "story", null),
    item("bugs/x", "bug", null),
    item("todos/t", "todo", null),
  ];
  assert.deepEqual(
    buildField(items, null, "P")
      .stars.map((s) => s.id)
      .sort(),
    ["bugs/x", "e", "s"],
  );
  assert.deepEqual(
    buildField(items, "e/f", "P")
      .stars.map((s) => s.id)
      .sort(),
    ["e/f/010", "e/f/bugs/b"],
  );
});

test("buildField: an edge runs from blocker to dependent, lifted to the stars that hold them; self edges drop", () => {
  const items = [
    item("a", "feature", null),
    item("a/010", "story", "a"),
    item("a/020", "story", "a", { blockedBy: ["a/010"] }),
    item("b", "feature", null),
    item("b/010", "story", "b", { blockedBy: ["a/020"] }),
  ];
  const field = buildField(items, null, "P");
  // a/020 > a/010 lies inside a and drops; b/010 waits for a/020, lifted to a > b.
  assert.deepEqual(edges(field), ["a>b", `b>${GOAL}`]);
  assert.deepEqual(
    field.stars.filter((s) => s.guest),
    [],
  );
});

test("buildField: draws only the effective direct blockers", () => {
  const items = [
    item("done", "story", null, { status: "done" }),
    item("open", "story", null),
    item("waiting", "story", null, {
      blockedBy: ["done", "open"],
      blocked: ["open"],
    }),
  ];

  const field = buildFieldOf(items, null, "P");
  assert.deepEqual(edges(field), [
    `done>${GOAL}`,
    "open>waiting",
    `waiting>${GOAL}`,
  ]);
});

test("buildField: a blocker outside the level becomes a guest; the blockers of the level itself feed every root", () => {
  const items = [
    item("x", "feature", null),
    item("x/010", "story", "x"),
    item("f", "feature", null, { blockedBy: ["g"] }),
    item("f/010", "story", "f", { blockedBy: ["x/010"] }),
    item("f/020", "story", "f"),
    item("f/030", "story", "f", { blockedBy: ["f/020"] }),
    item("g", "story", null),
  ];
  const field = buildField(items, "f", "P");
  // Roots are f/010 and f/020: a guest before f/010 does not count.
  assert.deepEqual(edges(field), [
    `f/010>${GOAL}`,
    "f/020>f/030",
    `f/030>${GOAL}`,
    "g>f/010",
    "g>f/020",
    "x/010>f/010",
  ]);
  assert.deepEqual(
    field.stars
      .filter((s) => s.guest)
      .map((s) => s.id)
      .sort(),
    ["g", "x/010"],
  );
});

test("buildField: a lane to the goal from every star without exit; rank is the longest path", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f"),
    item("f/020", "story", "f", { blockedBy: ["f/010"] }),
    item("f/030", "story", "f", { blockedBy: ["f/010", "f/020"] }),
    item("f/040", "story", "f"),
  ];
  const field = buildField(items, "f", "P");
  assert.deepEqual(edges(field), [
    "f/010>f/020",
    "f/010>f/030",
    "f/020>f/030",
    `f/030>${GOAL}`,
    `f/040>${GOAL}`,
  ]);
  assert.deepEqual(
    field.stars.map((s) => [s.id, s.rank]),
    [
      ["f/010", 0],
      ["f/020", 1],
      ["f/030", 2],
      ["f/040", 0],
    ],
  );
});

test("buildField: stars of a cycle stay on rank 0, what follows the cycle ranks above it", () => {
  const items = [
    item("a", "story", null, { blockedBy: ["b"] }),
    item("b", "story", null, { blockedBy: ["a"] }),
    item("c", "story", null, { blockedBy: ["b"] }),
  ];
  const field = buildField(items, null, "P");
  assert.deepEqual(
    field.stars.map((s) => [s.id, s.rank]),
    [
      ["a", 0],
      ["b", 0],
      ["c", 1],
    ],
  );
});

test("buildField: a blocker the work store does not list is an error naming both ids", () => {
  assert.throws(
    () =>
      buildField(
        [item("a", "story", null, { blockedBy: ["gone"] })],
        null,
        "P",
      ),
    /a .*gone/,
  );
});

test("buildField: a level that is no epic or feature, or unknown, is an error", () => {
  const items = [item("s", "story", null)];
  assert.throws(() => buildField(items, "s", "P"), /s/);
  assert.throws(() => buildField(items, "nope", "P"), /nope/);
});

// --- states, doors, head ---

test("buildField: each story and bug carries its delivery, an epic or feature none", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f"),
    item("f/020", "story", "f", { delivery: "built" }),
    item("f/030", "story", "f", { status: "done" }),
    item("f/040", "story", "f", { delivery: "unmet" }),
    item("f/050", "story", "f", { delivery: "accepted" }),
    item("f/bugs/b", "bug", "f", { delivery: "built" }),
    item("g", "feature", null),
    item("g/010", "story", "g"),
  ];
  assert.deepEqual(
    buildField(items, "f", "P").stars.map((s) => [s.id, s.delivery]),
    [
      ["f/010", "open"],
      ["f/020", "built"],
      ["f/030", "verified"],
      ["f/040", "unmet"],
      ["f/050", "accepted"],
      ["f/bugs/b", "built"],
    ],
  );
  assert.deepEqual(
    buildField(items, null, "P").stars.map((s) => [s.id, s.delivery]),
    [
      ["f", null],
      ["g", null],
    ],
  );
});

test("buildField: a star blocked only by a blocker outside the field is blocked, and the blocker shows as a guest", () => {
  const items = [
    item("x", "feature", null),
    item("x/010", "story", "x", { delivery: "built", review: true }),
    item("f", "feature", null),
    item("f/010", "story", "f", { blockedBy: ["x/010"], status: "blocked" }),
  ];
  const field = buildField(items, "f", "P");
  assert.equal(star(field, "f/010").state, "blocked");
  assert.deepEqual(
    [star(field, "x/010").guest, star(field, "x/010").delivery],
    [true, "built"],
  );
});

test("buildField: closed, free, blocked, an open bug, a guest and the goal", () => {
  const items = [
    item("f", "feature", null, { title: "Feld" }),
    item("f/010", "story", "f", { status: "done" }),
    item("f/020", "story", "f", { blockedBy: ["f/010"], blocked: [] }),
    item("f/030", "story", "f", { blockedBy: ["f/020"], status: "blocked" }),
    item("f/040", "story", "f", { blockedBy: ["g"] }),
    item("f/bugs/b", "bug", "f"),
    item("f/050", "story", "f", { status: "wontfix" }),
    item("f/060", "story", "f", { triage: "needs-info" }),
    item("g", "story", null, { status: "doing" }),
  ];
  const field = buildField(items, "f", "P");
  assert.deepEqual(
    field.stars.map((s) => [s.id, s.state, s.guest, s.bug]),
    [
      ["f/010", "closed", false, false],
      ["f/020", "free", false, false],
      ["f/030", "blocked", false, false],
      ["f/040", "blocked", false, false],
      ["f/bugs/b", "free", false, true],
      ["f/050", "closed", false, false],
      // A triage holds the entry for the user: not startable, so not free.
      ["f/060", "blocked", false, false],
      ["g", "free", true, false],
    ],
  );
  assert.equal(field.kind, "feature");
  assert.equal(field.title, "Feld");
  // Wontfix counts neither as done nor in the total.
  assert.deepEqual([field.done, field.total, field.next], [1, 6, 2]);
  assert.equal(field.reached, false);
});

test("buildField: a door carries a ring over its direct children, an epic a second over every story below; wontfix is not counted", () => {
  const items = [
    item("e", "epic", null, { blockedBy: [] }),
    item("e/f", "feature", "e", { status: "done" }),
    item("e/f/010", "story", "e/f", { status: "done" }),
    item("e/f/020", "story", "e/f", { status: "wontfix" }),
    item("e/g", "feature", "e"),
    item("e/g/010", "story", "e/g", { status: "done" }),
    item("e/g/020", "story", "e/g"),
    item("e/g/bugs/b", "bug", "e/g"),
    item("e/h", "feature", "e"),
    item("s", "story", null, { done: 2, total: 5 }),
  ];
  const top = buildField(items, null, "P");
  assert.deepEqual(star(top, "e").ring, { state: "free", done: 1, total: 3 });
  assert.deepEqual(star(top, "e").outer, { state: "free", done: 2, total: 4 });
  assert.equal(star(top, "s").ring, null);
  assert.deepEqual(star(top, "s").progress, { done: 2, total: 5 });
  assert.equal(top.kind, "project");
  assert.equal(top.title, "P");
  const epic = buildField(items, "e", "P");
  assert.deepEqual(star(epic, "e/f").ring, {
    state: "closed",
    done: 1,
    total: 1,
  });
  assert.equal(star(epic, "e/f").outer, null);
  // A feature without children is no door.
  assert.equal(star(epic, "e/h").ring, null);
});

test("buildField: a container whose every story is wontfix is closed and frees its dependents, as blocked_by settles it", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f", { status: "wontfix" }),
    item("g", "feature", null, { blockedBy: ["f"], blocked: [] }),
    item("g/010", "story", "g"),
    item("h", "feature", null),
    { ...item("i", "feature", null), delivered: true },
  ];
  const top = buildField(items, null, "P");
  assert.equal(star(top, "f").state, "closed");
  assert.equal(star(top, "g").state, "free");
  // A container without any story or bug keeps blocking unless it was delivered once.
  assert.equal(star(top, "h").state, "free");
  assert.equal(star(top, "i").state, "closed");
});

test("standingLevel: an existing epic or feature stays, a vanished one gives way to its nearest ancestor, else the project", () => {
  const items = [
    item("e", "epic", null),
    item("e/f", "feature", "e"),
    item("e/f/010", "story", "e/f"),
  ];
  assert.equal(standingLevel(items, "e/f"), "e/f");
  assert.equal(standingLevel(items, "e/gone"), "e");
  assert.equal(standingLevel(items, "e/f/010"), "e/f");
  assert.equal(standingLevel(items, "x/y"), null);
  assert.equal(standingLevel(items, null), null);
});

test("buildField: a delivered unit is closed, built without review included; one that awaits its review stays open and shows it", () => {
  const items = [
    item("e", "epic", null),
    item("e/f", "feature", "e"),
    item("e/f/010", "story", "e/f", { delivery: "built" }),
    item("e/f/020", "story", "e/f", { delivery: "built", review: true }),
    item("e/f/030", "story", "e/f", { delivery: "unmet" }),
    item("e/g", "feature", "e"),
    item("e/g/010", "story", "e/g", { delivery: "built" }),
  ];
  const field = buildField(items, "e/f", "P");
  assert.deepEqual(
    field.stars.map((s) => [s.id, s.state === "closed", s.review]),
    [
      ["e/f/010", true, false],
      ["e/f/020", false, true],
      ["e/f/030", false, false],
    ],
  );
  const epic = buildField(items, "e", "P");
  assert.deepEqual(
    [star(epic, "e/f").state, star(epic, "e/g").state],
    ["free", "closed"],
  );
  const top = buildField(items, null, "P");
  // The epic's second ring counts every delivered unit below it.
  assert.deepEqual(
    [star(top, "e").outer?.done, star(top, "e").outer?.total],
    [2, 4],
  );
});

test("buildField: a field whose stars are all closed has reached its goal", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f", { status: "done" }),
    item("f/020", "story", "f", { status: "wontfix" }),
  ];
  const field = buildField(items, "f", "P");
  assert.deepEqual(
    [field.done, field.total, field.next, field.reached],
    [1, 1, 0, true],
  );
});

test("buildField: no lane leads into a closed star; a closed blocker draws no lane and brings no guest", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f", { status: "done" }),
    item("f/020", "story", "f", { status: "done", blockedBy: ["f/010"] }),
    item("f/030", "story", "f", { status: "done" }),
    item("f/040", "story", "f", { status: "done" }),
    item("f/050", "story", "f", { blockedBy: ["f/040"], blocked: [] }),
    item("f/060", "story", "f"),
    // Done while its blocker is still open.
    item("f/070", "story", "f", { status: "done", blockedBy: ["f/060"] }),
    item("f/080", "story", "f", { status: "wontfix" }),
  ];
  const field = buildField(items, "f", "P");
  assert.deepEqual(
    field.edges.filter((e) => e.to !== GOAL),
    [],
  );
  // The closed blocker of the level is history.
  const reached = buildField(
    [
      item("f", "feature", null, { blockedBy: ["g"], blocked: [] }),
      item("f/010", "story", "f", { status: "done" }),
      item("g", "story", null, { status: "done" }),
    ],
    "f",
    "P",
  );
  assert.deepEqual(
    reached.stars.map((s) => s.id),
    ["f/010"],
  );
});

// --- geometry ---

test("layout: closed stars gather on the far side of the goal, apart from each other; the bands hold only the rest", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f"),
    item("f/020", "story", "f", { blockedBy: ["f/010"] }),
    // A done chain of three ranks no longer stretches the field.
    item("f/030", "story", "f", { status: "done" }),
    item("f/031", "story", "f", { status: "done", blockedBy: ["f/030"] }),
    item("f/032", "story", "f", { status: "done", blockedBy: ["f/031"] }),
    ...Array.from({ length: 14 }, (_, i) =>
      item(`f/1${String(i).padStart(2, "0")}`, "story", "f", {
        status: "done",
      }),
    ),
  ];
  const field = buildField(items, "f", "P");
  const closed = field.stars
    .filter((s) => s.state === "closed")
    .map((s) => s.id);
  assert.equal(closed.length, 17);
  for (const horizontal of [false, true]) {
    const points = layout(field, horizontal).points;
    const goal = known(points.get(GOAL));
    assert.deepEqual(goal, horizontal ? { x: 480, y: 0 } : { x: 0, y: -240 });
    for (const id of closed) {
      const p = known(points.get(id));
      const d = Math.hypot(p.x - goal.x, p.y - goal.y);
      assert.ok(d >= 50 && d <= 160, `${id} lies ${d} from the goal`);
      // Beyond the goal: right of it horizontal, above it upright.
      assert.ok(
        horizontal ? p.x > goal.x : p.y < goal.y,
        `${id} lies on the near side`,
      );
      for (const other of closed) {
        const q = known(points.get(other));
        if (other !== id)
          assert.ok(
            Math.hypot(p.x - q.x, p.y - q.y) >= 24,
            `${id} and ${other} lie closer than 24`,
          );
      }
    }
  }
  // Each ring of the constellation is an arc from its first star to its last.
  const { points, orbits } = layout(field, true);
  const goal = known(points.get(GOAL));
  assert.equal(orbits.length, 3);
  for (const ring of orbits) {
    const on = closed.filter(
      (id) =>
        Math.abs(
          Math.hypot(
            known(points.get(id)).x - goal.x,
            known(points.get(id)).y - goal.y,
          ) - ring.r,
        ) < 1e-6,
    );
    assert.ok(on.length > 0, `no star on the ring of ${ring.r}`);
    const angles = on.map((id) =>
      Math.atan2(
        known(points.get(id)).y - goal.y,
        known(points.get(id)).x - goal.x,
      ),
    );
    assert.ok(
      Math.abs(Math.min(...angles) - ring.from) < 1e-9 &&
        Math.abs(Math.max(...angles) - ring.to) < 1e-9,
    );
  }
  const all = buildField(
    [
      item("f", "feature", null),
      item("f/010", "story", "f", { status: "done" }),
    ],
    "f",
    "P",
  );
  assert.deepEqual(layout(all, true).points.get(GOAL), { x: 0, y: 0 });
  assert.equal(
    layout(buildField(items.slice(0, 3), "f", "P"), true).orbits.length,
    0,
  );
});

test("goalLanePath: a lane meets the goal on its rim, on the side facing its blocker, arriving straight at the centre", () => {
  const goal = { x: 500, y: 0 };
  for (const a of [
    { x: 0, y: -200 },
    { x: 0, y: 0 },
    { x: 260, y: 300 },
  ]) {
    const path = goalLanePath([a], goal, true);
    const nums = known(path.match(/-?[\d.]+/g)).map(Number);
    assert.deepEqual(nums.slice(0, 2), [a.x, a.y]);
    const [c2x, c2y, ex, ey] = nums.slice(-4) as [
      number,
      number,
      number,
      number,
    ];
    assert.ok(
      Math.abs(Math.hypot(ex - goal.x, ey - goal.y) - GOAL_PORT) < 0.1,
      `ends ${Math.hypot(ex - goal.x, ey - goal.y)} from the centre`,
    );
    assert.ok(
      ex < goal.x && Math.sign(ey - goal.y) === Math.sign(a.y - goal.y),
      "ends on the side of its blocker",
    );
    // The last control point lies on the ray from the centre through the end.
    const askew =
      Math.atan2(c2y - goal.y, c2x - goal.x) -
      Math.atan2(ey - goal.y, ex - goal.x);
    assert.ok(Math.abs(askew) < 0.01, `the lane arrives askew by ${askew} rad`);
  }
  // Upright the goal lies above and the lanes arrive from below.
  const up = known(
    goalLanePath([{ x: -100, y: 200 }], { x: 0, y: -100 }, false).match(
      /-?[\d.]+/g,
    ),
  ).map(Number);
  assert.ok(known(up.at(-1)) > -100 && known(up.at(-2)) < 0);
});

test("pickLabels: the first label of each place wins, a later one overlapping it stays hidden", () => {
  const box = (x: number, y: number, w = 100) => ({
    minX: x,
    minY: y,
    maxX: x + w,
    maxY: y + 14,
  });
  const shown = pickLabels([
    { id: "a", box: box(0, 0) },
    { id: "b", box: box(50, 5) },
    { id: "c", box: box(0, 20) },
    { id: "d", box: box(101, 0) },
  ]);
  assert.deepEqual([...shown].sort(), ["a", "c", "d"]);
});

test("scatter: the same id scatters the same way, within the band", () => {
  assert.deepEqual(scatter("a/010"), scatter("a/010"));
  assert.notDeepEqual(scatter("a/010"), scatter("a/020"));
  for (const id of ["a", "b", "c/d", "e/f/g", "010-x"]) {
    const { along, across } = scatter(id);
    assert.ok(
      Math.abs(along) <= 24 && Math.abs(across) <= 24,
      `${id}: ${along}, ${across}`,
    );
  }
});

test("layout: one band per rank, upwards and the goal on top; horizontal from left to right", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f"),
    item("f/020", "story", "f", { blockedBy: ["f/010"] }),
    item("f/030", "story", "f", { blockedBy: ["f/020"] }),
  ];
  const field = buildField(items, "f", "P");
  const up = layout(field, false).points;
  const y = (id: string) => known(up.get(id)).y;
  assert.ok(
    y("f/010") > y("f/020") && y("f/020") > y("f/030") && y("f/030") > y(GOAL),
  );
  // The scatter stays inside the band: each rank 120 px apart, the shift at most 24.
  assert.ok(Math.abs(y("f/020") - (-120 - scatter("f/020").across)) < 1e-9);
  assert.deepEqual(up.get(GOAL), { x: 0, y: -360 });
  const across = layout(field, true).points;
  const x = (id: string) => known(across.get(id)).x;
  assert.ok(
    x("f/010") < x("f/020") && x("f/020") < x("f/030") && x("f/030") < x(GOAL),
  );
  // Horizontal the ranks lie 240 px apart, room for the labels along x.
  assert.ok(Math.abs(x("f/020") - (240 + scatter("f/020").across)) < 1e-9);
  assert.deepEqual(across.get(GOAL), { x: 720, y: 0 });
  // Horizontal every lane between stars is a cubic with both control points at half the x way.
  field.edges.forEach((edge, i) => {
    if (edge.to === GOAL) return;
    const a = known(across.get(edge.from));
    const b = known(across.get(edge.to));
    assert.equal(
      lanePath([a, b], i, true),
      `M${a.x},${a.y} C${(a.x + b.x) / 2},${a.y} ${(a.x + b.x) / 2},${b.y} ${b.x},${b.y}`,
    );
  });
});

test("layout: a lane that skips a band passes it at a waypoint, ordered and spaced with the stars there", () => {
  const items = [
    item("f", "feature", null),
    item("f/a", "story", "f"),
    item("f/b", "story", "f"),
    item("f/c", "story", "f"),
    item("f/d", "story", "f", { blockedBy: ["f/b"] }),
  ];
  const field = buildField(items, "f", "P");
  const { points, via } = layout(field, true);
  // Lanes from a star to its neighbour band have no waypoint.
  assert.deepEqual(via.get(laneKey({ from: "f/b", to: "f/d" })), []);
  const [pa] = known(via.get(laneKey({ from: "f/a", to: GOAL })));
  const [pc] = known(via.get(laneKey({ from: "f/c", to: GOAL })));
  assert.ok(pa !== undefined && pc !== undefined);
  const d = known(points.get("f/d"));
  // In band 1, left to right, at the band's place along the rank axis.
  assert.deepEqual([pa.x, pc.x], [240, 240]);
  // a above d above c, as in band 0; the waypoint keeps its lane's place where it can.
  assert.ok(
    pa.y < d.y - scatter("f/d").along / 2 &&
      d.y - scatter("f/d").along / 2 < pc.y,
  );
  assert.ok(
    Math.abs(pa.y - (known(points.get("f/a")).y - scatter("f/a").along / 2)) <
      1e-9,
  );
  // The lanes run through their waypoints.
  assert.match(lanePath([known(points.get("f/a")), pa], 0, true), /^M/);
  assert.ok(
    goalLanePath(
      [known(points.get("f/a")), pa],
      known(points.get(GOAL)),
      true,
    ).includes(`${pa.x},${pa.y}`),
  );
});

test("layout: a band gathers its stars around the mean place of their blockers, a spread apart", () => {
  const items = [
    item("f", "feature", null),
    item("f/a", "story", "f"),
    item("f/b", "story", "f"),
    item("f/c", "story", "f"),
    item("f/d", "story", "f", { blockedBy: ["f/c"] }),
    item("f/e", "story", "f", { blockedBy: ["f/c"] }),
  ];
  const field = buildField(items, "f", "P");
  for (const horizontal of [false, true]) {
    const points = layout(field, horizontal).points;
    // The place along the band without the scatter.
    const along = (id: string) => {
      const p = known(points.get(id));
      return horizontal ? p.y - scatter(id).along / 2 : p.x - scatter(id).along;
    };
    const spread = horizontal ? 84 : 170;
    assert.ok(Math.abs(along("f/c") - spread) < 1e-9);
    // d and e flank c a spread apart, nudged off it only by the waypoints of a's and b's lanes.
    assert.ok(Math.abs(along("f/e") - along("f/d") - spread) < 1e-9);
    assert.ok(along("f/d") < along("f/c") && along("f/c") < along("f/e"));
  }
});

test("layout: a band of more than five stars wraps into rows 80 px apart, the goal one band above the last row", () => {
  const items = [
    item("f", "feature", null),
    ...["1", "2", "3", "4", "5", "6", "7"].map((n) =>
      item(`f/0${n}`, "story", "f"),
    ),
  ];
  const points = layout(buildField(items, "f", "P"), false).points;
  const rows = new Set(
    [...points.entries()]
      .filter(([id]) => id !== GOAL)
      .map(([id, p]) => Math.round(-p.y - scatter(id).across)),
  );
  assert.deepEqual(
    [...rows].sort((a, b) => a - b),
    [0, 80],
  );
  assert.deepEqual(points.get(GOAL), { x: 0, y: -200 });
  // The lanes of the first row pass the second at waypoints, which keep clear of its stars.
  const { via, points: at } = layout(buildField(items, "f", "P"), false);
  const front = [...at.keys()].filter(
    (id) =>
      id !== GOAL &&
      Math.round(-known(at.get(id)).y - scatter(id).across) === 0,
  );
  const back = [...at.keys()].filter(
    (id) => id !== GOAL && !front.includes(id),
  );
  for (const id of front) {
    const [p] = known(via.get(laneKey({ from: id, to: GOAL })));
    assert.ok(
      p !== undefined && p.y === -80,
      `${id} passes the second row without a waypoint`,
    );
    for (const other of back)
      assert.ok(
        Math.abs(p.x - (known(at.get(other)).x - scatter(other).along)) >=
          (170 + 24) / 2 - 1e-9,
      );
  }
  for (const id of back)
    assert.deepEqual(via.get(laneKey({ from: id, to: GOAL })), []);
});

test("layout: a level without stars still places the guests of its own blockers", () => {
  const items = [
    item("f", "feature", null, { blockedBy: ["g"] }),
    item("g", "story", null),
  ];
  const points = layout(buildField(items, "f", "P"), false).points;
  assert.ok(points.has("g") && points.has(GOAL));
});

test("fit: the bounds fill the area within the padding, centred; the zoom keeps to 0.4 and 1.6", () => {
  const box = bounds([
    { x: 0, y: 0 },
    { x: 1000, y: 500 },
  ]);
  assert.deepEqual(box, { minX: 0, minY: 0, maxX: 1000, maxY: 500 });
  const view = fitView(box, 1000, 700, 100);
  assert.equal(view.k, 0.8);
  assert.deepEqual([view.x + 500 * view.k, view.y + 250 * view.k], [500, 350]);
  // A small field keeps about its size rather than filling the tab.
  assert.equal(
    fitView(
      bounds([
        { x: 0, y: 0 },
        { x: 200, y: 100 },
      ]),
      1000,
      700,
      100,
    ).k,
    FIT_ZOOM,
  );
  assert.equal(fitView(bounds([{ x: 0, y: 0 }]), 1000, 700, 100).k, FIT_ZOOM);
  assert.equal(
    fitView(
      bounds([
        { x: 0, y: 0 },
        { x: 100_000, y: 0 },
      ]),
      1000,
      700,
      100,
    ).k,
    MIN_ZOOM,
  );
});

test("stepTo: an arrow key moves to the nearest star on its side, the one nearer its axis first; none past the edge", () => {
  const points = new Map([
    ["a", { x: 0, y: 0 }],
    ["b", { x: 100, y: 10 }],
    ["c", { x: 90, y: -80 }],
    ["d", { x: -100, y: 0 }],
    ["e", { x: 0, y: 100 }],
  ]);
  assert.equal(stepTo(points, "a", "ArrowRight"), "b");
  assert.equal(stepTo(points, "a", "ArrowLeft"), "d");
  assert.equal(stepTo(points, "a", "ArrowDown"), "e");
  assert.equal(stepTo(points, "a", "ArrowUp"), "c");
  assert.equal(stepTo(points, "e", "ArrowDown"), null);
  assert.throws(() => stepTo(points, "x", "ArrowUp"), /x/);
});

test("reveal: a point inside the margin keeps the view, one outside shifts it just enough", () => {
  const view = { x: 0, y: 0, k: 2 };
  assert.equal(reveal(view, { x: 100, y: 100 }, 800, 600, 50), view);
  // At zoom 2 the point (500, 10) lies at (1000, 20): 250 too far right and 30 too high.
  assert.deepEqual(reveal(view, { x: 500, y: 10 }, 800, 600, 50), {
    x: -250,
    y: 30,
    k: 2,
  });
});

test("sightWidth: a star stays in sight left of a panel over the right edge, or anywhere once the panel leaves no room", () => {
  assert.equal(sightWidth(700, { width: 336, height: 300, y: 200 }, 80), 364);
  assert.equal(sightWidth(700, { width: 0, height: 0, y: 200 }, 80), 700);
  // A star well below the panel stays where it is.
  assert.equal(sightWidth(700, { width: 336, height: 300, y: 460 }, 80), 700);
  // At 320 px the panel covers nearly all of the field: the whole width counts.
  assert.equal(sightWidth(320, { width: 304, height: 300, y: 200 }, 80), 320);
});

test("zoomAt: keeps the point under the pointer and stops at 0.4 and 6", () => {
  const view = { x: 10, y: 20, k: 1 };
  const zoomed = zoomAt(view, 2, 110, 120);
  assert.deepEqual(zoomed, { x: -90, y: -80, k: 2 });
  assert.equal(zoomAt(view, 100, 0, 0).k, 6);
  assert.equal(zoomAt(view, 0.01, 0, 0).k, 0.4);
  assert.deepEqual([MIN_ZOOM, MAX_ZOOM], [0.4, 6]);
});

test("lanePath: upright a quadratic arc shifted ±22 by the lane index, horizontal a cubic with both controls at half x", () => {
  const a = { x: 0, y: 100 };
  const b = { x: 0, y: 0 };
  assert.equal(lanePath([a, b], 0, false), "M0,100 Q-22.0,50.0 0,0");
  assert.equal(lanePath([a, b], 1, false), "M0,100 Q22.0,50.0 0,0");
  assert.equal(
    lanePath(
      [
        { x: 0, y: 0 },
        { x: 100, y: 40 },
      ],
      0,
      true,
    ),
    "M0,0 C50,0 50,40 100,40",
  );
  // Through waypoints a chain of cubics, each leaving and arriving along the rank axis.
  assert.equal(
    lanePath(
      [
        { x: 0, y: 0 },
        { x: 100, y: 40 },
        { x: 200, y: 0 },
      ],
      0,
      true,
    ),
    "M0,0 C50,0 50,40 100,40 C150,40 150,0 200,0",
  );
  assert.equal(
    lanePath(
      [
        { x: 0, y: 0 },
        { x: 40, y: -100 },
        { x: 0, y: -200 },
      ],
      0,
      false,
    ),
    "M0,0 C0,-50 40,-50 40,-100 C40,-150 0,-150 0,-200",
  );
});

// --- start page ---

test("startPage: the map from 640 px tab width, below it the list; the list stays", () => {
  assert.equal(MAP_MIN_WIDTH, 640);
  assert.equal(startPage("map", 640), "map");
  assert.equal(startPage("map", 639), "list");
  assert.equal(startPage("list", 1200), "list");
});

// --- lists: what the node panel names as waited for ---

test('fieldLists: "Up next" are the free stars, "Waiting" the blocked ones with their open blockers, a guest by id', () => {
  const items = [
    item("x", "feature", null),
    item("x/010", "story", "x"),
    item("g", "story", null, { status: "done" }),
    item("f", "feature", null, { blockedBy: ["g"], blocked: [] }),
    item("f/010", "story", "f", { blockedBy: ["x/010"] }),
    item("f/020", "story", "f"),
    item("f/030", "story", "f", { blockedBy: ["f/020"] }),
    item("f/040", "story", "f", { status: "done" }),
    item("f/050", "story", "f", { triage: "needs-info" }),
    item("f/060", "story", "f", { blockedBy: ["f/040"], blocked: [] }),
  ];
  assert.deepEqual(fieldLists(buildField(items, "f", "P")), {
    level: "f",
    title: "T f",
    next: [
      { id: "f/020", title: "T f/020" },
      { id: "f/060", title: "T f/060" },
    ],
    // The closed guest g and the done f/040 hold nothing up; f/050 waits for the user, not a star.
    waiting: [
      { id: "f/010", title: "T f/010", waitsFor: ["x/010"] },
      { id: "f/030", title: "T f/030", waitsFor: ["T f/020"] },
      { id: "f/050", title: "T f/050", waitsFor: [] },
    ],
  });
});

test("fieldLists: a descent swaps the lists; the project level names the project", () => {
  const items = [
    item("a", "feature", null),
    item("a/010", "story", "a"),
    item("b", "feature", null, { blockedBy: ["a"] }),
  ];
  const top = fieldLists(buildField(items, null, "P"));
  assert.deepEqual(
    [
      top.level,
      top.title,
      top.next.map((n) => n.id),
      top.waiting.map((w) => w.id),
    ],
    [null, "P", ["a"], ["b"]],
  );
  const down = fieldLists(buildField(items, "a", "P"));
  assert.deepEqual(
    [down.level, down.next.map((n) => n.id), down.waiting],
    ["a", ["a/010"], []],
  );
});

// --- pulse ---

test("pulseStart: wave and beat start when the pulse head reaches the star, upright rising and horizontal to the right, for the default and a tuned pulse", () => {
  const tuned: Pulse = {
    length: 40,
    speed: 35,
    gap: 140,
    core: 3,
    glow: 0,
    opacity: 0.5,
  };
  for (const pulse of [DEFAULT_PULSE, tuned]) {
    assert.equal(pulsePeriod(pulse), pulse.gap / pulse.speed);
    const same = (a: number, b: number) =>
      Math.abs(a - b) < 1e-9 || Math.abs(Math.abs(a - b) - pulse.gap) < 1e-9;
    const onLine = (s: number) => ((s % pulse.gap) + pulse.gap) % pulse.gap;
    for (const horizontal of [false, true]) {
      for (const p of [
        { x: 0, y: 0 },
        { x: 140, y: -140 },
        { x: -70, y: 70 },
        { x: 512, y: -377 },
        { x: 33, y: 901 },
      ]) {
        const t = pulseStart(p, horizontal, pulse);
        assert.ok(t >= 0 && t < pulsePeriod(pulse), `${t}`);
        // At that moment a head of the timeline lies where the star lies on the timeline.
        assert.ok(
          same(pulseHead(t, pulse), onLine(horizontal ? p.x : -p.y)),
          `${horizontal} ${JSON.stringify(p)}`,
        );
      }
    }
  }
  // Upright the head rises: at 70 px/s a star 140 px higher is reached two seconds later; horizontal 140 px further right.
  assert.equal(DEFAULT_PULSE.speed, 70);
  assert.equal(pulseStart({ x: 0, y: -140 }, false, DEFAULT_PULSE), 2);
  assert.equal(pulseStart({ x: 140, y: 0 }, true, DEFAULT_PULSE), 2);
  assert.equal(pulseStart({ x: 140, y: 0 }, false, DEFAULT_PULSE), 0);
  assert.equal(pulseStart({ x: 0, y: -140 }, true, DEFAULT_PULSE), 0);
  // At half the speed a star 70 px higher is reached two seconds later; the period of 4 s wraps 140 px to 0.
  assert.equal(pulseStart({ x: 0, y: -70 }, false, tuned), 2);
  assert.equal(pulseStart({ x: 0, y: -140 }, false, tuned), 0);
  assert.equal(pulseHead(1, tuned), 35);
  // In the layout a star of a later rank is reached later within one period.
  const field = buildField(
    [
      item("f", "feature", null),
      item("f/010", "story", "f"),
      item("f/020", "story", "f", { blockedBy: ["f/010"] }),
    ],
    "f",
    "P",
  );
  for (const horizontal of [false, true]) {
    const points = layout(field, horizontal).points;
    assert.notEqual(
      pulseStart(known(points.get("f/010")), horizontal, DEFAULT_PULSE),
      pulseStart(known(points.get("f/020")), horizontal, DEFAULT_PULSE),
    );
  }
});

test("pulseFault: names the first value out of its range, then a length beyond the gap; none for a valid pulse", () => {
  assert.equal(pulseFault(DEFAULT_PULSE), null);
  assert.deepEqual(pulseFault({ ...DEFAULT_PULSE, speed: 0 }), {
    key: "speed",
    kind: "range",
  });
  assert.deepEqual(pulseFault({ ...DEFAULT_PULSE, opacity: 1.5 }), {
    key: "opacity",
    kind: "range",
  });
  assert.deepEqual(pulseFault({ ...DEFAULT_PULSE, core: Number.NaN }), {
    key: "core",
    kind: "range",
  });
  assert.deepEqual(pulseFault({ ...DEFAULT_PULSE, glow: "5" }), {
    key: "glow",
    kind: "range",
  });
  assert.deepEqual(pulseFault({ ...DEFAULT_PULSE, length: 400, gap: 300 }), {
    key: "length",
    kind: "longerThanGap",
  });
  assert.equal(pulseFault({ ...DEFAULT_PULSE, length: 300, gap: 300 }), null);
});

test("isOpen and arriving: a lane is open while its blocker is not closed; a waiting star and the goal pulse only where an open lane arrives", () => {
  const items = [
    item("f", "feature", null),
    item("f/010", "story", "f", { status: "done" }),
    item("f/020", "story", "f", { blockedBy: ["f/010"] }),
    item("f/030", "story", "f", { blockedBy: ["f/020"] }),
    item("f/040", "story", "f", { blockedBy: ["f/050"] }),
    item("f/050", "story", "f", { status: "done" }),
  ];
  const field = buildField(items, "f", "P");
  const open = field.edges
    .filter((e) => isOpen(field, e))
    .map((e) => `${e.from}>${e.to}`)
    .sort();
  assert.deepEqual(open, [`f/020>f/030`, `f/030>${GOAL}`, `f/040>${GOAL}`]);
  assert.equal(star(field, "f/030").state, "blocked");
  assert.equal(arriving(field, "f/030"), true);
  // f/040 is free; its only lane in comes from a closed star.
  assert.equal(arriving(field, "f/040"), false);
  assert.equal(arriving(field, GOAL), true);
  const reached = buildField(
    [
      item("f", "feature", null),
      item("f/010", "story", "f", { status: "done" }),
    ],
    "f",
    "P",
  );
  assert.equal(reached.reached, true);
  assert.equal(arriving(reached, GOAL), false);
});

// --- node panel ---

test("unlocks: a star frees itself and every star its lanes lead to, up to the goal; nothing behind it or beside it", () => {
  const items = [
    item("a", "story", null),
    item("b", "story", null, { blockedBy: ["a"] }),
    item("c", "story", null, { blockedBy: ["b"] }),
    item("d", "story", null, { blockedBy: ["a"] }),
    item("x", "story", null),
    item("y", "story", null, { blockedBy: ["x"] }),
  ];
  const field = buildField(items, null, "P");
  assert.deepEqual([...unlocks(field, "b")].sort(), [GOAL, "b", "c"]);
  assert.deepEqual([...unlocks(field, "a")].sort(), [GOAL, "a", "b", "c", "d"]);
  assert.deepEqual([...unlocks(field, "y")].sort(), [GOAL, "y"]);
});

// --- levels: the way between project, epics and features ---

const levelItems = [
  item("e", "epic", null),
  item("e/f", "feature", "e"),
  item("e/f/010", "story", "e/f"),
  item("g", "feature", null),
];

test("levelChain: the levels from the project (null) down to the given one", () => {
  assert.deepEqual(levelChain(levelItems, null), [null]);
  assert.deepEqual(levelChain(levelItems, "e/f"), [null, "e", "e/f"]);
});

test("levelChain: a level missing from the items throws and names it", () => {
  assert.throws(() => levelChain(levelItems, "gone"), /gone/);
});

test("cutFeatureWork: a cut feature's stories and bugs at any depth; null on any other level", () => {
  const items = [
    item("e", "epic", null),
    { ...item("e/f", "feature", "e"), maturity: "cut" as const },
    item("e/f/010", "story", "e/f"),
    { ...item("e/f/sub", "feature", "e/f"), maturity: "cut" as const },
    item("e/f/sub/010", "bug", "e/f/sub"),
    item("e/f/todo", "todo", "e/f"),
    { ...item("g", "feature", null), maturity: "specified" as const },
  ];
  assert.deepEqual(cutFeatureWork(items, "e/f"), ["e/f/010", "e/f/sub/010"]);
  assert.equal(cutFeatureWork(items, "g"), null);
  assert.equal(cutFeatureWork(items, "e"), null);
  assert.equal(cutFeatureWork(items, null), null);
});

test("childOn: the child of the ancestor on the way down to the id; null when the id lies elsewhere", () => {
  assert.equal(childOn(levelItems, null, "e/f/010"), "e");
  assert.equal(childOn(levelItems, "e", "e/f/010"), "e/f");
  assert.equal(childOn(levelItems, "e/f", "e/f"), null);
  assert.equal(childOn(levelItems, "g", "e/f"), null);
});
