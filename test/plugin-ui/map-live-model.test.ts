// What the map shows live, without DOM: src/host/plugin-ui/map/live-model.ts. Harvested with its
// cases from the predecessor's map.
import { describe, expect, it } from "vitest";
import {
  agentsRoom,
  agentsUnder,
  badgeOf,
  clearSigns,
  doorLogos,
  focusFailure,
  followsEnd,
  type LiveInputs,
  liveInputs,
  readLiveWork,
  signLift,
  unlinkedAgents,
} from "../../src/host/plugin-ui/map/live-model.ts";
import type {
  LiveWork,
  RunWorker,
  SingleSession,
  WorkspaceAgent,
} from "../../src/host/plugin-worker.contract/index.ts";

const worker = (story: string, over: Partial<RunWorker> = {}): RunWorker => ({
  story,
  step: "build",
  agent: "claude",
  terminal: `term-${story}`,
  state: "working",
  ...over,
});

const agent = (over: Partial<WorkspaceAgent>): WorkspaceAgent => ({
  terminal: "term-x",
  title: "x",
  agent: "claude",
  state: "working",
  focus: null,
  focusError: null,
  ...over,
});

const STARS = ["e", "e/f", "e/f/010-a", "e/f/020-b", "e/g/010-c"];

const at = (
  workers: RunWorker[] = [],
  agents: WorkspaceAgent[] = [],
  sessions: SingleSession[] = [],
): LiveInputs => ({ workers, sessions, agents, stars: STARS });

const session = (
  item: string,
  over: Partial<SingleSession> = {},
): SingleSession => ({
  terminal: "term-x",
  item,
  agent: "codex",
  model: null,
  effort: null,
  started: "2026-11-25T09:00:00.000Z",
  ...over,
});

const live = (
  over: Partial<Extract<LiveWork, { kind: "live" }>> = {},
): LiveWork => ({
  kind: "live",
  workers: { kind: "workers", workers: [] },
  agents: { kind: "agents", agents: [] },
  ...over,
});

describe("readLiveWork", () => {
  it("takes an answer of the shape the editor knows", () => {
    expect(readLiveWork(live())).toEqual(live());
    const gone = { kind: "no-workspace", problem: { problem: "none-focused" } };
    expect(readLiveWork(gone)).toEqual(gone);
  });

  it("refuses the answer of a worker that runs other code, which the map could not read", () => {
    for (const answer of [
      null,
      { kind: "live" },
      { ...live(), workers: { kind: "workers" } },
      { ...live(), workers: { kind: "workers", workers: [undefined] } },
      { ...live(), agents: { kind: "agents" } },
    ])
      expect(readLiveWork(answer)).toBeNull();
  });
});

describe("liveInputs", () => {
  it("takes the workers, sessions and agents of the answers, none of a part that failed or while none came", () => {
    const answer = live({
      workers: { kind: "workers", workers: [worker("e/f/010-a")] },
      agents: { kind: "error", cause: "no" },
    });
    const sessions = [session("e/f/010-a")];
    expect(liveInputs(answer, { kind: "sessions", sessions }, STARS)).toEqual({
      workers: [worker("e/f/010-a")],
      sessions,
      agents: [],
      stars: STARS,
    });
    expect(liveInputs(null, { kind: "error", cause: "no" }, STARS)).toEqual({
      workers: [],
      sessions: [],
      agents: [],
      stars: STARS,
    });
  });
});

describe("badgeOf", () => {
  it("gives the star the worker of its story with its step and state, the last one when two are at work", () => {
    const inputs = at([
      worker("e/f/010-a"),
      worker("e/f/010-a", { step: "verify", terminal: "term-v" }),
      worker("e/f/020-b", { state: null }),
    ]);
    expect(badgeOf(inputs, "e/f/010-a")).toEqual({
      agent: "claude",
      terminal: "term-v",
      state: "working",
      step: "verify",
    });
    expect(badgeOf(inputs, "e/f/020-b")?.state).toBeNull();
    expect(badgeOf(inputs, "e/g/010-c")).toBeNull();
  });

  it("puts an agent of the workspace at its focus, with Orca's state and no step; it moves with it", () => {
    const there = at(
      [],
      [agent({ focus: "e/g/010-c", state: "waiting", agent: null })],
    );
    expect(badgeOf(there, "e/g/010-c")).toEqual({
      agent: null,
      terminal: "term-x",
      state: "waiting",
      step: null,
    });
    expect(badgeOf(there, "e/f/010-a")).toBeNull();
    const moved = at([], [agent({ focus: "e/f/010-a" })]);
    expect(badgeOf(moved, "e/g/010-c")).toBeNull();
    expect(badgeOf(moved, "e/f/010-a")?.terminal).toBe("term-x");
  });

  it("shows a run's worker at its task even where its tool calls name another item, and before other agents at the same star", () => {
    const inputs = at(
      [worker("e/f/010-a", { terminal: "term-w" })],
      [
        agent({ terminal: "term-w", focus: "e/f/020-b" }),
        agent({ focus: "e/f/010-a" }),
      ],
    );
    expect(badgeOf(inputs, "e/f/010-a")?.terminal).toBe("term-w");
    expect(badgeOf(inputs, "e/f/020-b")).toBeNull();
  });

  it("places no agent without a terminal", () => {
    const inputs = at([], [agent({ terminal: null, focus: "e/f/010-a" })]);
    expect(badgeOf(inputs, "e/f/010-a")).toBeNull();
  });
});

describe("a single session", () => {
  it("sits at the item it started at until its focus moves", () => {
    const fresh = at([], [agent({ agent: null })], [session("e/f/010-a")]);
    expect(badgeOf(fresh, "e/f/010-a")).toEqual({
      agent: "codex",
      terminal: "term-x",
      state: "working",
      step: null,
    });
    const moved = at(
      [],
      [agent({ focus: "e/f/020-b" })],
      [session("e/f/010-a")],
    );
    expect(badgeOf(moved, "e/f/010-a")).toBeNull();
    expect(badgeOf(moved, "e/f/020-b")?.terminal).toBe("term-x");
  });

  it("shows no badge while Orca lists no agent in its terminal", () => {
    expect(badgeOf(at([], [], [session("e/f/010-a")]), "e/f/010-a")).toBeNull();
  });

  it("comes before an agent of the workspace at the same star", () => {
    const inputs = at(
      [],
      [agent({}), agent({ terminal: "term-o", focus: "e/f/010-a" })],
      [session("e/f/010-a")],
    );
    expect(badgeOf(inputs, "e/f/010-a")?.terminal).toBe("term-x");
  });

  it("never stands in the list of agents without a work item", () => {
    const inputs = at([], [agent({ focus: "gone" })], [session("e/f/010-a")]);
    expect(unlinkedAgents(inputs)).toEqual([]);
  });
});

describe("agentsUnder and doorLogos", () => {
  it("counts the agents below a door, not those on the door itself", () => {
    const inputs = at(
      [worker("e/f"), worker("e/f/010-a")],
      [agent({ focus: "e/f/020-b", agent: "codex" })],
    );
    expect(agentsUnder(inputs, "e/f")).toEqual(["codex", "claude"]);
    expect(agentsUnder(inputs, "e/g/010-c")).toEqual([]);
  });

  it("shows each kind of agent once and at most three", () => {
    expect(doorLogos(["a", "b", "a", null, "d"])).toEqual(["a", "b", null]);
  });
});

describe("unlinkedAgents", () => {
  it("lists the agents without a star, who needs the user first, then by title", () => {
    const inputs = at(
      [worker("e/f/010-a", { terminal: "term-w" })],
      [
        agent({ terminal: "term-w", title: "Worker" }),
        agent({ terminal: "term-f", title: "Focused", focus: "e/f/020-b" }),
        agent({ terminal: "term-t", title: "Todo", focus: "todos/tidy" }),
        agent({ terminal: "term-b", title: "Blocked", state: "blocked" }),
        agent({ terminal: null, title: "Anonymous", state: "done" }),
        agent({ terminal: "term-a", title: "Asking", state: "waiting" }),
      ],
    );
    expect(unlinkedAgents(inputs).map((a) => a.title)).toEqual([
      "Blocked",
      "Asking",
      "Todo",
      "Anonymous",
    ]);
  });
});

describe("focusFailure", () => {
  it("names the first agent whose turn cannot place it, null while all can", () => {
    const lost = agent({
      title: "Fix",
      focusError: "The store does not parse.",
    });
    expect(focusFailure([agent({})])).toBeNull();
    expect(focusFailure([agent({}), lost])).toEqual({
      title: "Fix",
      cause: "The store does not parse.",
    });
  });
});

describe("the signs above the stars", () => {
  const field = { width: 700, minX: 0, maxX: 1000 };

  it("keep four fifths of their size on screen while the field zooms out, at most doubled", () => {
    expect([0.25, 0.4, 0.5, 0.8, 3].map(signLift)).toEqual([2, 2, 1.6, 1, 1]);
  });

  it("pull the view sideways while a badge reaches past an edge, within the room the field leaves", () => {
    const view = { x: 40, y: 0, k: 0.5 };
    const left = [{ x: 0, half: 70 }];
    expect(clearSigns(view, left, field)).toEqual({ x: 64, y: 0, k: 0.5 });
    expect(clearSigns(view, left, { ...field, width: 550 })).toEqual({
      x: 50,
      y: 0,
      k: 0.5,
    });
    expect(
      clearSigns({ x: -300, y: 0, k: 0.5 }, [{ x: 1980, half: 70 }], {
        width: 700,
        minX: 1000,
        maxX: 1980,
      }),
    ).toEqual({ x: -354, y: 0, k: 0.5 });
    const flush = { x: -300, y: 0, k: 0.5 };
    expect(
      clearSigns(flush, [{ x: 1980, half: 70 }], {
        width: 700,
        minX: 600,
        maxX: 1980,
      }),
    ).toBe(flush);
  });

  it("leave the view while all are inside, none is there, or they cannot fit both edges", () => {
    const view = { x: 200, y: 0, k: 1 };
    expect(clearSigns(view, [{ x: 0, half: 70 }], field)).toBe(view);
    expect(clearSigns(view, [], field)).toBe(view);
    const wide = { x: 40, y: 0, k: 1 };
    const both = [
      { x: 0, half: 70 },
      { x: 640, half: 70 },
    ];
    expect(clearSigns(wide, both, field)).toBe(wide);
  });
});

describe("agentsRoom", () => {
  it("keeps the stars clear of the list, at most a third of the field", () => {
    expect(agentsRoom(40, 600, 90)).toBe(0);
    expect(agentsRoom(100, 600, 90)).toBe(58);
    expect(agentsRoom(400, 600, 90)).toBe(200);
  });
});

describe("followsEnd", () => {
  it("follows the end while the peek stands at it or within 8 px", () => {
    expect(followsEnd({ top: 492, height: 800, client: 300 })).toBe(true);
    expect(followsEnd({ top: 500, height: 800, client: 300 })).toBe(true);
    expect(followsEnd({ top: 400, height: 800, client: 300 })).toBe(false);
  });
});
