import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { installMod } from "../../src/host/herdr-app/index.ts";
import { texts } from "../../src/host/plugin-ui/native/texts.ts";

let home: string;
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), "board-"));
});
afterEach(async () => {
  vi.useRealTimers();
  await rm(home, { recursive: true, force: true });
});

const story = {
  id: "one",
  title: "One",
  type: "story",
  parent: null,
  blocked: [],
  disposition: null,
  delivery: "open",
  delivered: false,
  awaitsReview: false,
  done: null,
};
const work = {
  kind: "content",
  items: [story],
  board: { pipelines: {}, debts: [], deliveredAt: {} },
};
const eventAt = (x: number) => ({
  position: { x, y: 2 },
  local_position: { x, y: 2 },
  bounds: { width: 120, height: 80 },
  modifiers: {},
});
async function board(overrides: Record<string, unknown> = {}) {
  const folder = await installMod({
    appHome: home,
    launch: { argv: ["oxo"], env: {} },
  });
  const { BoardController } = await import(
    join(folder, "views/board-controller.js")
  );
  vi.useFakeTimers();
  const answers: Record<string, unknown> = {
    "work.list": work,
    "runs.board": { kind: "runs", runs: [] },
    "pipelines.list": {
      kind: "pipelines",
      pipelines: ["default", "quick"].map((name) => ({
        kind: "usable",
        name,
        steps: [],
      })),
      defaultAgent: "agent",
    },
    "work.live": { kind: "failed" },
    "sessions.list": { kind: "sessions", sessions: [] },
    "project.settings": { kind: "settings", settings: { worktree: true } },
    "runs.start": { kind: "started", runId: "started" },
    "requirements.open": { kind: "done" },
    "requirements.pipeline": { kind: "done" },
    ...overrides,
  };
  const request = vi.fn(
    async (name: string, _input: object, _context?: unknown) => {
      if (!(name in answers)) throw new Error(name);
      if (answers[name] instanceof Error) throw answers[name];
      return answers[name];
    },
  );
  let focused: unknown;
  const context = {
    focus_handle() {
      return {
        focus() {
          focused = this;
        },
        is_focused() {
          return focused === this;
        },
      };
    },
    spawn: (run: () => void) => run(),
    notify: vi.fn(),
    timer: {
      every(ms: number, run: () => void) {
        const id = setInterval(run, ms);
        return { cancel: () => clearInterval(id) };
      },
      after(ms: number, run: () => void) {
        const id = setTimeout(run, ms);
        return { cancel: () => clearTimeout(id) };
      },
    },
  };
  const startAt = vi.fn();
  const showing = vi.fn(() => true);
  const paneFocus = vi.fn();
  const view = new BoardController({
    text: texts.en,
    facade: { request },
    startAt,
    showing,
    focus: paneFocus,
  });
  view.show(context);
  await vi.advanceTimersByTimeAsync(0);
  const key = (key: string, shift = false) =>
    view.key({ key, modifiers: { shift } }, context);
  return { view, request, answers, context, startAt, showing, paneFocus, key };
}

it("preloads with the lightweight pipeline list and reports a failed read instead of empty cards", async () => {
  const { view, request, answers } = await board();
  expect(request).toHaveBeenCalledWith("pipelines.list", { project: null });
  expect(view.model.cards.open[0].item.title).toBe("One");
  answers["runs.board"] = { kind: "error", cause: "Busy" };
  view.refresh();
  await vi.advanceTimersByTimeAsync(0);
  expect(view.load).toEqual({ kind: "error", detail: "Busy" });
});

it.each(["control", "shift", "plain"])(
  "keeps a four pixel %s click a click",
  async (modifier) => {
    const { view, request } = await board();
    view.down(view.model.cards.open[0], {
      ...eventAt(0),
      modifiers: { [modifier]: true },
    });
    view.move(eventAt(4), "open");
    view.release(eventAt(4), "open");
    view.release(eventAt(4), null);
    await vi.advanceTimersByTimeAsync(0);
    expect([...view.picked]).toEqual(modifier === "plain" ? [] : ["one"]);
    expect(
      request.mock.calls.filter(([name]) => name === "requirements.open"),
    ).toHaveLength(modifier === "plain" ? 1 : 0);
    expect(view.actions.pending).toEqual([]);
  },
);

it.each(["escape", "outside"])(
  "cancels a drag on %s and then takes the poll it held",
  async (reason) => {
    const { view, answers, key } = await board();
    const card = view.model.cards.open[0];
    view.down(card, eventAt(0));
    view.move(eventAt(6), "active");
    answers["work.list"] = { ...work, items: [{ ...story, title: "Changed" }] };
    view.refresh();
    await vi.advanceTimersByTimeAsync(0);
    expect(view.model.cards.open[0].item.title).toBe("One");
    if (reason === "escape") key("escape");
    view.release(eventAt(reason === "outside" ? -1 : 6), null);
    view.release(eventAt(6), "active");
    await vi.advanceTimersByTimeAsync(0);
    expect(view.actions.pending).toEqual([]);
    expect(view.model.cards.open[0].item.title).toBe("Changed");
  },
);

it("consumes both shifted arrows at the edge, separates Space and Enter and undoes before the fifth tick", async () => {
  const { view, key, request } = await board();
  view.handle("card-one").focus();
  expect(key("left", true)).toBe(true);
  key("space");
  expect([...view.picked]).toEqual(["one"]);
  key("enter");
  expect(key("right", true)).toBe(true);
  await vi.advanceTimersByTimeAsync(4000);
  expect(
    request.mock.calls.filter(([name]) => name === "requirements.open"),
  ).toHaveLength(1);
  expect(view.actions.pending[0].left).toBe(1);
  view.actions.undo(view.actions.pending[0]);
  await vi.advanceTimersByTimeAsync(2000);
  expect(view.model.cards.open[0].item.id).toBe("one");
  expect(request.mock.calls.map(([name]) => name)).not.toContain("runs.start");
});

it("drops a mixed selection as one run through consent after five seconds even out of sight", async () => {
  const { view, request, context, showing } = await board({
    "work.list": {
      ...work,
      items: [story, { ...story, id: "two" }],
      board: { ...work.board, pipelines: { two: "quick" } },
    },
  });
  view.toggle("two");
  view.toggle("one");
  view.down(view.model.cards.open[1], eventAt(0));
  view.move(eventAt(5), "active");
  view.release(eventAt(5), "active");
  view.release(eventAt(5), null);
  await vi.advanceTimersByTimeAsync(0);
  expect(view.actions.pending).toEqual([
    { items: ["one", "two"], pipeline: null, left: 0, worktree: true },
  ]);
  view.actions.choose(view.actions.pending[0], "quick");
  showing.mockReturnValue(false);
  await vi.advanceTimersByTimeAsync(4999);
  expect(request.mock.calls.map(([name]) => name)).not.toContain("runs.start");
  await vi.advanceTimersByTimeAsync(1);
  expect(request.mock.calls.filter(([name]) => name === "runs.start")).toEqual([
    [
      "runs.start",
      expect.objectContaining({
        items: ["one", "two"],
        pipeline: "quick",
        worktree: true,
      }),
      context,
    ],
  ]);
});

it("opens a talk for a human card without scheduling a run", async () => {
  const { view, startAt, key, context } = await board({
    "work.list": {
      ...work,
      items: [{ ...story, disposition: "ready-for-human" }],
    },
  });
  view.handle("card-one").focus();
  key("right", true);
  expect(startAt).toHaveBeenCalledWith(
    { id: "one", title: "One", built: false, talk: "ready-for-human" },
    context,
  );
  expect(view.actions.pending).toEqual([]);
});

it("merges the run of the second card once and keeps the conflict on both cards", async () => {
  const run = {
    runId: "group",
    items: ["one", "two"],
    pipeline: "quick",
    worktree: true,
    coordinator: "c",
    started: "2026-12-01T10:00:00Z",
    merged: false,
    now: {
      kind: "known",
      coordinatorClosed: true,
      tasks: [
        { taskId: "a", title: "one build", worker: null, state: "completed" },
      ],
    },
    starts: {},
    unmet: [],
  };
  const { view, request, context, key } = await board({
    "work.list": { ...work, items: [story, { ...story, id: "two" }] },
    "runs.board": { kind: "runs", runs: [run] },
    "runs.merge": {
      kind: "conflict",
      branch: "run/group",
      base: "main",
      files: ["page.css"],
    },
  });
  view.handle("card-two").focus();
  key("right", true);
  await vi.advanceTimersByTimeAsync(0);
  expect(request.mock.calls.filter(([name]) => name === "runs.merge")).toEqual([
    ["runs.merge", { project: null, runId: "group" }, context],
  ]);
  for (const card of view.model.cards.active)
    expect(card.reason).toContain("page.css");
});

it("keeps a merged card busy until the board has read the merge", async () => {
  const run = {
    runId: "solo",
    items: ["one"],
    pipeline: "default",
    worktree: true,
    coordinator: "c",
    started: "2026-12-01T10:00:00Z",
    merged: false,
    now: {
      kind: "known",
      coordinatorClosed: true,
      tasks: [
        { taskId: "a", title: "one build", worker: null, state: "completed" },
      ],
    },
    starts: {},
    unmet: [],
  };
  const { view, answers, key } = await board({
    "runs.board": { kind: "runs", runs: [run] },
    "runs.merge": { kind: "merged", branch: "run/solo", base: "main" },
  });
  let answerWork = (_work: object) => {};
  answers["work.list"] = new Promise((resolve) => {
    answerWork = resolve;
  });
  view.handle("card-one").focus();
  key("right", true);
  await vi.advanceTimersByTimeAsync(0);
  expect(view.model.cards.active[0].reason).toBe("Sending…");
  answerWork({ ...work, items: [{ ...story, delivered: true }] });
  answers["runs.board"] = {
    kind: "runs",
    runs: [{ ...run, merged: true }],
  };
  await vi.advanceTimersByTimeAsync(0);
  expect(view.actions.merging.size).toBe(0);
});

it("shows the cards without the agents' marks when nobody can name the agents", async () => {
  const { view } = await board({
    "work.live": new Error("no answer"),
    "sessions.list": { kind: "error", cause: "Broken" },
  });
  expect(view.load.kind).toBe("content");
  expect(view.model.cards.open).toHaveLength(1);
});

it("moves the keyboard on when its element goes, and leaves a folded section folded", async () => {
  const { view, answers, paneFocus } = await board();
  const read = async () => {
    view.refresh();
    await vi.advanceTimersByTimeAsync(0);
  };
  view.handle("card-one").focus();
  view.expanded.delete("open");
  await read();
  expect(view.expanded.has("open")).toBe(false);

  view.menu = "pipe-one";
  view.handle("pipe-one").focus();
  answers["work.list"] = {
    ...work,
    items: [{ ...story, awaitsReview: true }],
  };
  await read();
  expect(view.handle("card-one").is_focused()).toBe(true);
  expect(view.menu).toBeNull();

  answers["work.list"] = { kind: "error", cause: "Busy" };
  await read();
  expect(paneFocus).toHaveBeenCalledOnce();
});

it("applies a card pipeline to the selection and shows an inline failure until a press", async () => {
  const { view, request, context, key } = await board({
    "work.list": { ...work, items: [story, { ...story, id: "two" }] },
    "requirements.pipeline": { kind: "error", cause: "Gone" },
  });
  view.toggle("one");
  view.toggle("two");
  view.save("two", "quick");
  await vi.advanceTimersByTimeAsync(6000);
  expect(request).toHaveBeenCalledWith(
    "requirements.pipeline",
    { project: null, ids: ["one", "two"], pipeline: "quick" },
    context,
  );
  expect(view.message).toContain("Gone");
  key("escape");
  expect(view.message).toBeNull();
});
