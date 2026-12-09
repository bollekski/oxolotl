import { describe, expect, it } from "vitest";
import {
  fitField,
  isEmptyWork,
  MapState,
  pathCommands,
  startAction,
  startTarget,
  workOf,
} from "../../src/host/herdr-app/mod/views/map-state.js";
import * as model from "../../src/host/plugin-ui/native/map.ts";
import { en } from "../../src/host/plugin-ui/texts/en.ts";
import type {
  LiveWork,
  WorkList,
  WorkspaceAgent,
} from "../../src/host/ui-facade.contract/index.ts";
import type {
  Delivery,
  ItemStatus,
  WorkItemType,
} from "../../src/logic/work.contract/index.ts";

// Story portable-views/100-native-map: the pane's map without gpui-kit. map-state.js runs here on
// the sources of the HTML map's model; map.js and map-field.js are checked by `herdr-app check`.

const units = (delivery: Delivery | null): Record<Delivery, number> => ({
  open: delivery === "open" ? 1 : 0,
  built: delivery === "built" ? 1 : 0,
  verified: delivery === "verified" ? 1 : 0,
  unmet: 0,
  accepted: 0,
});

const item = (
  id: string,
  type: WorkItemType,
  parent: string | null,
  over: { delivery?: Delivery; blockedBy?: string[] } = {},
): ItemStatus => {
  const unit = type === "story" || type === "bug";
  const delivery = unit ? (over.delivery ?? "open") : null;
  return {
    id,
    type,
    title: `T ${id}`,
    parent,
    blockedBy: over.blockedBy ?? [],
    delivery,
    delivered: delivery === null ? null : delivery === "verified",
    awaitsReview: delivery === null ? null : false,
    maturity: unit ? null : "cut",
    due: null,
    done: null,
    disposition: null,
    blocked: over.blockedBy ?? [],
    progress: { units: units(delivery), criteria: { ticked: 1, total: 3 } },
  };
};

/** The epic `e` holds the open story `e/a` and `e/b`, which waits for it; `s` stands beside it. */
const items: ItemStatus[] = [
  item("e", "epic", null),
  item("e/a", "story", "e"),
  item("e/b", "story", "e", { blockedBy: ["e/a"] }),
  item("s", "story", null),
];

const content = (
  list: ItemStatus[],
): Extract<WorkList, { kind: "content" }> => ({
  kind: "content",
  project: "shop",
  items: list,
  todos: [],
  debts: [],
  frontier: [],
});

const size = { width: 600, height: 420 };

/** The time the map's clock tells, in ms; a test moves it forward. */
let clockMs = 0;

function mapOf(list: ItemStatus[] = items): MapState {
  clockMs = 0;
  const map = new MapState(model, size, () => clockMs);
  map.setWork(content(list));
  return map;
}

const agent = (over: Partial<WorkspaceAgent>): WorkspaceAgent => ({
  terminal: "t1",
  title: "fixing",
  agent: "claude",
  state: "working",
  focus: null,
  focusError: null,
  ...over,
});

const live = (agents: WorkspaceAgent[]): LiveWork => ({
  kind: "live",
  workers: {
    kind: "workers",
    workers: [
      {
        story: "e/a",
        step: "build",
        agent: "codex",
        terminal: "t9",
        state: "blocked",
      },
    ],
  },
  agents: { kind: "agents", agents },
});

describe("the answer of work.list", () => {
  it.each([
    [{ kind: "empty", workDir: null }, null],
    [{ kind: "not-set-up" }, null],
  ] as [WorkList, null][])(
    "%j leaves the map without work items",
    (answer, expected) => {
      expect(workOf(answer)).toBe(expected);
    },
  );

  it("names the store's cause when it failed", () => {
    expect(() =>
      workOf({ kind: "error", cause: "reqs/x.md: bad front matter" }),
    ).toThrow("reqs/x.md: bad front matter");
  });

  it.each([
    [[], true],
    [[item("s", "story", null)], false],
  ] as [ItemStatus[], boolean][])(
    "with the items %j is empty: %s",
    (list, empty) => {
      expect(isEmptyWork(model, content(list))).toBe(empty);
    },
  );
});

describe("Start in the node panel", () => {
  it.each([
    ["open", { id: "s", title: "T s", built: false }],
    ["built", { id: "s", title: "T s", built: true }],
    ["verified", null],
  ] as [Delivery, unknown][])(
    "a %s story starts with %j",
    (delivery, target) => {
      expect(startTarget(item("s", "story", null, { delivery }))).toEqual(
        target,
      );
    },
  );

  it("opens the start of the target with the click's context", () => {
    const opened: unknown[] = [];
    const pane = {
      startAt: (target: string, cx: string) => opened.push(target, cx),
    };
    startAction(pane, "s")("cx");
    expect(opened).toEqual(["s", "cx"]);
  });

  it("an epic offers none", () => {
    expect(startTarget(item("e", "epic", null))).toBeNull();
  });
});

describe("the field", () => {
  it("shows the project level with the keyboard on its first free star", () => {
    const map = mapOf();
    expect(map.field?.stars.map((star) => star.id)).toEqual(["e", "s"]);
    expect(map.stop).toBe("e");
    expect(map.crumbs()).toEqual([{ level: null, label: "shop" }]);
  });

  it("opens a door's level and Esc climbs back onto the door", () => {
    const map = mapOf();
    map.activate("e");
    expect([map.level, map.crumbs().map((crumb) => crumb.label)]).toEqual([
      "e",
      ["shop", "T e"],
    ]);
    map.stop = "e/b";
    expect(map.back()).toBe(true);
    expect([map.level, map.stop]).toEqual([null, "e"]);
    expect(map.back()).toBe(false);
  });

  it("opens the node panel of a story with the agent at work on it, and Esc closes it", () => {
    const map = mapOf();
    map.go("e");
    map.setLive(live([]), { kind: "sessions", sessions: [] });
    map.activate("e/a");
    expect(map.node()).toMatchObject({
      star: { id: "e/a" },
      item: { id: "e/a" },
      badge: {
        terminal: "t9",
        agent: "codex",
        step: "build",
        state: "blocked",
      },
    });
    map.back();
    expect([map.node(), map.level]).toEqual([null, "e"]);
  });

  it("names the work item that keeps the field from being drawn", () => {
    const map = mapOf([item("s", "story", null, { blockedBy: ["gone"] })]);
    expect(map.problem).toEqual({
      kind: "unknownBlocker",
      item: "s",
      blocker: "gone",
    });
  });

  it("steps with an arrow to the star on that side", () => {
    const map = mapOf();
    const [e, s] = [map.pointOf("e"), map.pointOf("s")];
    const toward = e.x < s.x ? "right" : "left";
    map.step(toward);
    expect(map.stop).toBe("s");
  });

  // The pane switches views with the arrows the map hands back.
  it("takes an arrow only while a star lies on that side", () => {
    const map = mapOf();
    const toward = map.pointOf("e").x < map.pointOf("s").x ? "right" : "left";
    expect(map.step(toward)).toBe(true);
    expect(map.step(toward)).toBe(false);
    expect(map.stop).toBe("s");
  });
});

describe("the camera", () => {
  it("pans by the pointer's way once it moved farther than a click", () => {
    const map = mapOf();
    const rest = map.view();
    map.pressAt({ x: 100, y: 100 });
    map.dragTo({ x: 102, y: 101 });
    expect([map.view(), map.dragged()]).toEqual([rest, false]);
    map.dragTo({ x: 130, y: 90 });
    expect(map.view()).toEqual({ ...rest, x: rest.x + 30, y: rest.y - 10 });
    expect(map.dragged()).toBe(true);
  });

  it("zooms around the given point, and the rest position undoes pan and zoom", () => {
    const map = mapOf();
    const rest = map.view();
    const before = { x: (200 - rest.x) / rest.k, y: (100 - rest.y) / rest.k };
    map.zoom(1.25, 200, 100);
    expect(map.view().k).toBeCloseTo(rest.k * 1.25);
    expect(map.screen(before).x).toBeCloseTo(200);
    expect(map.screen(before).y).toBeCloseTo(100);
    map.home();
    rideOver(map);
    expect(map.view()).toEqual(rest);
  });

  it("keeps each level's view apart", () => {
    const map = mapOf();
    map.pan(40, 0);
    const moved = map.view();
    map.go("e");
    rideOver(map);
    expect(map.view()).toEqual(map.rest());
    map.go(null);
    rideOver(map);
    expect(map.view()).toEqual(moved);
  });
});

/** Moves the clock past the camera's ride and takes the frame. */
function rideOver(map: MapState) {
  clockMs += model.RIDE.ms;
  map.tick();
}

describe("the camera's ride (story portable-views/200)", () => {
  it("rides from where it stood to the new level's rest position in 320 ms", () => {
    const map = mapOf();
    const from = map.view();
    map.go("e");
    const rest = map.rest();
    const at = (ms: number) => {
      clockMs = ms;
      map.tick();
      return map.view();
    };
    expect(at(0)).toEqual(from);
    expect(at(160)).toEqual(model.rideView(from, rest, 160));
    expect(at(320)).toEqual(rest);
  });

  it("rides a star the keyboard reached out of sight into sight", () => {
    const map = mapOf();
    map.pan(-2000, 0);
    const away = map.view();
    map.select("s");
    expect(map.view()).toEqual(away);
    rideOver(map);
    const s = map.screen(map.pointOf("s"));
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(size.width);
  });

  it("with Motion off, jumps to the new level", () => {
    const map = mapOf();
    map.setSwitches({ horizontal: false, motion: false });
    map.go("e");
    expect(map.view()).toEqual(map.rest());
  });
});

describe("pulse, waves and glints (story portable-views/200)", () => {
  const cut = { ring: 8, period: 8, levels: 4 };
  const period = model.pulsePeriod(model.DEFAULT_PULSE);
  /** The map of `spread` with its clock at the second the pulse head reaches the star `id`, plus `share` of a period. */
  const beat = (id: string, share = 0) => {
    const map = mapOf(spread);
    const start = model.pulseStart(map.pointOf(id), false, model.DEFAULT_PULSE);
    clockMs = (start + share * period) * 1000;
    map.tick();
    return map;
  };

  it("lights the open lanes and the rings of the waiting stars an open lane reaches", () => {
    const map = beat("a", 0.5);
    const { lanes, rings } = map.litPulse(cut);
    expect(lanes).toHaveLength(map.lanes().length);
    // b and c wait for a.
    expect(rings).toHaveLength(2);
    const runs = [...lanes, ...rings].flat();
    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) {
      expect([0.25, 0.5, 0.75, 1]).toContain(run.light);
      expect(run.points.length).toBeGreaterThan(1);
    }
  });

  it("sends a wave from a free star when the pulse head reaches it, and from the goal where an open lane arrives", () => {
    const map = beat("d");
    const waves = map.waves();
    expect(waves.map((wave) => [wave.id, wave.kind])).toEqual([
      [model.GOAL, "goal"],
      ["a", "star"],
      ["d", "star"],
    ]);
    expect(waves[2]).toMatchObject({ scale: 1, opacity: 0.6 });
    expect(waves[2]?.at).toEqual(map.placed("d"));
  });

  it("sends two waves from a reached goal, half a period apart", () => {
    const map = mapOf([item("z", "story", null, { delivery: "verified" })]);
    const start = model.pulseStart(
      map.pointOf(model.GOAL),
      false,
      model.DEFAULT_PULSE,
    );
    clockMs = start * 1000;
    map.tick();
    const reached = map.waves().filter((wave) => wave.kind === "reached");
    expect(reached.map((wave) => wave.scale)).toEqual([1, 2.2]);
  });

  it("lets a closed star glint in the accent at 6 % of its period", () => {
    const map = beat("z", 0.06);
    const z = map.field?.stars.find((star) => star.id === "z");
    if (z === undefined) throw new Error("spread has the closed star z");
    const glint = map.glint(z);
    expect(glint?.scale).toBeCloseTo(1.8, 5);
    expect(glint?.lit).toBeCloseTo(1, 5);
  });

  it("asks for frames while they move and draws none with Motion off", () => {
    const map = beat("a");
    expect(map.tick()).toBe(true);
    map.turnMotion();
    expect(map.tick()).toBe(false);
    expect(map.litPulse(cut)).toEqual({ lanes: [], rings: [] });
    expect(map.waves()).toEqual([]);
  });
});

describe("the agents", () => {
  it("lists the agents at no star, who needs the user first, with a terminal to choose", () => {
    const map = mapOf();
    map.setLive(
      live([
        agent({ terminal: "t1", title: "b", state: "working" }),
        agent({ terminal: "t2", title: "a", state: "blocked" }),
        agent({ terminal: "t3", title: "at s", focus: "s" }),
      ]),
      { kind: "sessions", sessions: [] },
    );
    const { shown } = map.agents();
    expect(
      shown.kind === "agents" && shown.agents.map((a) => a.terminal),
    ).toEqual(["t2", "t1"]);
    expect([map.agentAt(1)?.terminal, map.agentAt(3)]).toEqual(["t2", null]);
    expect(map.badge("s")).toEqual({
      agent: "claude",
      terminal: "t3",
      state: "working",
      step: null,
    });
  });

  it("counts the agents below a door", () => {
    const map = mapOf();
    map.setLive(live([]), { kind: "sessions", sessions: [] });
    expect(map.under("e")).toEqual(["codex"]);
  });

  it.each([
    [null, { kind: "loading" }],
    [
      { kind: "failed", cause: "no answer" },
      { kind: "error", cause: "no answer" },
    ],
  ] as const)("shows %j as %j", (answer, shown) => {
    const map = mapOf();
    map.setLive(answer, null);
    expect(map.agents()).toEqual({ shown, workersFailure: null });
  });

  it("says why a badge may sit wrong when the single sessions are unread", () => {
    const map = mapOf();
    map.setLive(live([]), { kind: "error", cause: "store locked" });
    expect(map.placeFailure()).toEqual({
      kind: "sessions",
      cause: "store locked",
    });
  });
});

/** A project of loose stories: `a` frees `b` and `c`, `d` stands alone, `z` is done. */
const spread: ItemStatus[] = [
  item("a", "story", null),
  item("b", "story", null, { blockedBy: ["a"] }),
  item("c", "story", null, { blockedBy: ["a"] }),
  item("d", "story", null),
  item("z", "story", null, { delivery: "verified" }),
];

/** The ids of `points` from top to bottom and from left to right. */
function order(points: Map<string, { x: number; y: number }>) {
  const along = (axis: "x" | "y") =>
    [...points].sort(([, a], [, b]) => a[axis] - b[axis]).map(([id]) => id);
  return { down: along("y"), across: along("x") };
}

describe("the layout (story portable-views/170)", () => {
  it("places the open stars in the HTML map's upright layers and order", () => {
    const map = mapOf(spread);
    const html = model.layout(
      model.buildField(spread, null, "shop", []),
      false,
    );
    const open = (points: Map<string, { x: number; y: number }>) =>
      new Map(
        [...points].filter(([id]) =>
          ["a", "b", "c", "d", model.GOAL].includes(id),
        ),
      );
    const mod = new Map(
      ["a", "b", "c", "d", model.GOAL].map((id) => [
        id,
        map.screen(map.pointOf(id)),
      ]),
    );
    expect(order(mod)).toEqual(order(open(html.points)));
    // Upright the goal stands on top, rank 1 (b, c) above rank 0 (a, d).
    expect(order(mod)).toEqual({
      down: [model.GOAL, "b", "c", "a", "d"],
      across: ["b", "a", "c", model.GOAL, "d"],
    });
  });
});

describe("the rest position (story portable-views/170)", () => {
  /** The pane px the fit keeps around the points: a label's half beside, a badge above, a label below. */
  const room = { side: 112, above: 48, below: 56 };

  it.each([
    [{ width: 600, height: 420 }, 112, false],
    [{ width: 1600, height: 900 }, 112, false],
    [{ width: 320, height: 420 }, 80, false],
    [{ width: 600, height: 420 }, 112, true],
    [{ width: 1600, height: 900 }, 112, true],
    [{ width: 320, height: 420 }, 80, true],
  ])(
    "in %j puts every point inside and spans the width or height (horizontal: %s)",
    (pane, side, horizontal) => {
      const map = mapOf(spread);
      map.setSwitches({ horizontal, motion: true });
      map.resize(pane.width, pane.height);
      const placed = [
        ...map.points.values(),
        ...[...map.via.values()].flat(),
      ].map((p) => map.screen(p));
      const xs = placed.map((p) => p.x);
      const ys = placed.map((p) => p.y);
      const [left, right, top, bottom] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...ys),
        Math.max(...ys),
      ];
      expect(left).toBeGreaterThanOrEqual(side - 0.01);
      expect(right).toBeLessThanOrEqual(pane.width - side + 0.01);
      expect(top).toBeGreaterThanOrEqual(room.above - 0.01);
      expect(bottom).toBeLessThanOrEqual(pane.height - room.below + 0.01);
      const spansWidth =
        Math.abs(left - side) < 0.01 &&
        Math.abs(right - (pane.width - side)) < 0.01;
      const spansHeight =
        Math.abs(top - room.above) < 0.01 &&
        Math.abs(bottom - (pane.height - room.below)) < 0.01;
      expect(spansWidth || spansHeight).toBe(true);
    },
  );

  it("centres a single point at the zoom of 1", () => {
    expect(
      fitField(
        model,
        { minX: 10, minY: 20, maxX: 10, maxY: 20 },
        { width: 600, height: 420 },
      ),
    ).toEqual({ x: 290, y: 186, k: 1 });
  });
});

describe("the switch Horizontal (story portable-views/190)", () => {
  it("lays the field out as the HTML map's horizontal layout: layers from left to right, the goal on the right", () => {
    const map = mapOf(spread);
    map.setSwitches({ horizontal: true, motion: true });
    const html = model.layout(model.buildField(spread, null, "shop", []), true);
    const ids = ["a", "b", "c", "d", model.GOAL];
    for (const id of ids) expect(map.pointOf(id)).toEqual(html.points.get(id));
    const mod = new Map(ids.map((id) => [id, map.screen(map.pointOf(id))]));
    const x = (id: string) => mod.get(id)?.x ?? Number.NaN;
    // Rank 0 (a, d) leads, rank 1 (b, c) follows, the goal trails.
    expect(Math.max(x("a"), x("d"))).toBeLessThan(Math.min(x("b"), x("c")));
    expect(Math.max(x("b"), x("c"))).toBeLessThan(x(model.GOAL));
  });

  it("zooming out from a rest position below the smallest zoom keeps the view", () => {
    const map = mapOf(spread);
    map.setSwitches({ horizontal: true, motion: true });
    map.resize(320, 420);
    const rest = map.view();
    expect(rest.k).toBeLessThan(model.MIN_ZOOM);
    map.zoom(1 / 1.25);
    expect(map.view()).toEqual(rest);
  });

  /** The screen point of the star `id` laid out upright, once the field turned. */
  const turned = (motion: boolean) => {
    const map = mapOf(spread);
    map.setSwitches({ horizontal: false, motion });
    const upright = map.pointOf("b");
    map.turnHorizontal();
    return { map, upright, horizontal: map.pointOf("b") };
  };

  it("with Motion on, glides every star along the eased path in 900 ms", () => {
    const { map, upright, horizontal } = turned(true);
    const at = (ms: number) => {
      clockMs = ms;
      const running = map.tick();
      return { running, placed: map.placed("b") };
    };
    // The eased share of cubic-bezier(.3,.8,.2,1) at half the time.
    const half = 0.94003;
    expect(at(0).placed).toEqual(map.screen(upright));
    const mid = at(450);
    expect(mid.running).toBe(true);
    const between = map.screen({
      x: upright.x + (horizontal.x - upright.x) * half,
      y: upright.y + (horizontal.y - upright.y) * half,
    });
    expect(mid.placed.x).toBeCloseTo(between.x, 2);
    expect(mid.placed.y).toBeCloseTo(between.y, 2);
    expect(at(900).placed).toEqual(map.screen(horizontal));
    expect(map.behind()).toBe(1);
  });

  it("with Motion off, places every star at once", () => {
    const { map, horizontal } = turned(false);
    expect(map.tick()).toBe(false);
    expect(map.placed("b")).toEqual(map.screen(horizontal));
  });

  it("turning Motion off ends a glide under way at its targets", () => {
    const { map, horizontal } = turned(true);
    clockMs = 300;
    map.turnMotion();
    expect(map.tick()).toBe(false);
    expect(map.placed("b")).toEqual(map.screen(horizontal));
    expect(map.switches()).toEqual({ horizontal: true, motion: false });
  });
});

describe("the lanes (story portable-views/170)", () => {
  it("draws the lane of next work as the HTML map's curve, in the field's box", () => {
    const map = mapOf(spread);
    const lanes = map.lanes();
    expect(
      lanes.map((lane) => [lane.next, lane.path.map((c) => c.op).join("")]),
    ).toEqual([
      [true, "MQ"],
      [true, "MQ"],
      [false, "MC"],
      [false, "MC"],
      [true, "MCC"],
    ]);
    const from = map.screen(map.pointOf("a"));
    expect(lanes[0]?.path[0]?.points[0]).toEqual(from);
  });

  it("reads M, Q and C of a lane's path and names what it cannot draw", () => {
    expect(pathCommands("M0,100 Q-22.0,50.0 0,0")).toEqual([
      { op: "M", points: [{ x: 0, y: 100 }] },
      {
        op: "Q",
        points: [
          { x: -22, y: 50 },
          { x: 0, y: 0 },
        ],
      },
    ]);
    expect(() => pathCommands("M0,0 A5,5 0 0 1 9,9")).toThrow(
      'the lane path "M0,0 A5,5 0 0 1 9,9" holds "A5,5 0 0 1 9,9"',
    );
  });
});

describe("the caption of a star (story portable-views/180)", () => {
  const long = "Refunds reach the customer within three working days";
  const field = (): MapState => {
    const map = mapOf([
      { ...item("r", "story", null), title: long },
      item("s", "story", null),
    ]);
    map.stop = "s";
    return map;
  };
  const star = (map: MapState) => {
    const found = map.field?.stars.find((s) => s.id === "r");
    if (found === undefined) throw new Error("the field lacks the star r");
    return found;
  };
  const short = "Refunds reach the customer within…";

  it.each([
    ["at rest", (_map: MapState) => {}, short, []],
    ["hovered", (map: MapState) => map.hover("r", true), long, ["r"]],
    [
      "left again",
      (map: MapState) => {
        map.hover("r", true);
        map.hover("r", false);
      },
      short,
      [],
    ],
    [
      "with the keyboard on it",
      (map: MapState) => (map.stop = "r"),
      long,
      ["r"],
    ],
  ] as [string, (map: MapState) => void, string, string[]][])(
    "%s shows the label %j",
    (_case, pointer, label, detail) => {
      const map = field();
      pointer(map);
      expect(map.caption(star(map), en)).toMatchObject({ label, detail });
    },
  );
});
