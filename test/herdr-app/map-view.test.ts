import { describe, expect, it } from "vitest";
import {
  isEmptyWork,
  MapState,
  startAction,
  startTarget,
  workOf,
} from "../../src/host/herdr-app/mod/views/map-state.js";
import * as model from "../../src/host/plugin-ui/native/map.ts";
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

function mapOf(list: ItemStatus[] = items): MapState {
  const map = new MapState(model, size);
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
    expect(map.view()).toEqual(rest);
  });

  it("keeps each level's view apart", () => {
    const map = mapOf();
    map.pan(40, 0);
    const moved = map.view();
    map.go("e");
    expect(map.view()).toEqual(map.rest());
    map.go(null);
    expect(map.view()).toEqual(moved);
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
