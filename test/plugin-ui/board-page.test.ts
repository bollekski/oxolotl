import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import type { WorkContent } from "../../src/host/plugin-ui/board/model.ts";
import type { ItemStatus } from "../../src/logic/work.contract/index.ts";
import { Element } from "./fake-element.ts";

class BoardElement extends Element {
  readonly options: { value: string }[] = [];
  add(option: { value: string }) {
    this.options.push(option);
  }
  readonly classList = {
    add: (...names: string[]) => {
      this.className += ` ${names.join(" ")}`;
    },
  };
  override querySelectorAll(selector: string) {
    if (selector === "[data-key]")
      return this.descendants().filter(
        (node) => node.dataset.key !== undefined,
      );
    return super.querySelectorAll(selector);
  }
  byKey(key: string) {
    return this.find((node) => node.dataset.key === key);
  }
  fire(key: string, type: string, event: object = {}) {
    const handler = this.byKey(key).events.get(type) as (event: object) => void;
    handler(event);
  }
}

const story: ItemStatus = {
  id: "one",
  type: "story",
  title: "One",
  parent: null,
  blockedBy: [],
  blocked: [],
  delivery: "open",
  delivered: false,
  awaitsReview: false,
  maturity: null,
  due: null,
  done: null,
  disposition: null,
  progress: {
    units: { open: 1, built: 0, verified: 0, unmet: 0, accepted: 0 },
    criteria: { ticked: 0, total: 0 },
  },
};
const work: WorkContent = {
  kind: "content",
  project: "test",
  items: [story, { ...story, id: "two", title: "Two" }],
  board: { debts: [], pipelines: {}, deliveredAt: {} },
  todos: [],
  debts: [],
  frontier: [],
};
const project = { project: "/test" };
const plans = {
  kind: "pipelines",
  defaultAgent: "agent",
  pipelines: ["default", "quick"].map((name) => ({
    name,
    kind: "usable",
    steps: [],
  })),
};
const request = vi.fn(
  async (method: string, _input?: unknown): Promise<unknown> => {
    if (method === "project.settings")
      return { kind: "settings", settings: { worktree: true } };
    if (method === "pipelines.list") return plans;
    if (method === "runs.board") return { kind: "runs", runs: [] };
    if (method === "runs.start") return { kind: "started", runId: "r" };
    return { kind: "done" };
  },
);
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubGlobal("HTMLElement", BoardElement);
  vi.stubGlobal("document", {
    createElement: (tag: string) => new BoardElement(tag),
    createElementNS: (_namespace: string, tag: string) => new BoardElement(tag),
  });
  vi.stubGlobal(
    "Option",
    class {
      value: string;
      constructor(_text: string, value: string) {
        this.value = value;
      }
    },
  );
  vi.stubGlobal("addEventListener", vi.fn());
  vi.stubGlobal("removeEventListener", vi.fn());
  vi.stubGlobal("requestAnimationFrame", (draw: () => void) => draw());
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
async function open(
  locale: string,
  data: WorkContent,
  host = { reload: vi.fn(), talk: vi.fn() },
  hidden = false,
) {
  const { connect } = await import("../../src/host/plugin-ui/frame.ts");
  connect({
    identity: orca,
    locale,
    request,
    on: vi.fn(),
    onWorkspace: vi.fn(),
    theme: "",
    followFontSize: vi.fn(),
  });
  const { mountBoard } = await import("../../src/host/plugin-ui/board/page.ts");
  const root = new BoardElement("div");
  root.hidden = hidden;
  const page = mountBoard(
    root as unknown as HTMLElement,
    project,
    data,
    host.reload,
    host.talk,
  );
  page.enter();
  return { root, page };
}
it("keeps the active lane expanded, saves selected cards together and opens list details", async () => {
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  expect(root.byKey("active").getAttribute("aria-expanded")).toBe("true");
  expect(root.byKey("open").getAttribute("aria-expanded")).toBe("false");
  root.byKey("open").press();
  expect(root.byKey("pipe-one").className).toContain("b-unset");
  root.fire("card-one", "keydown", { key: " ", preventDefault: vi.fn() });
  root.fire("card-two", "click", { ctrlKey: true });
  root.byKey("pipe-one").press();
  root.byKey("one-quick").press();
  await vi.advanceTimersByTimeAsync(0);
  expect(request).toHaveBeenCalledWith("requirements.pipeline", {
    ...project,
    ids: ["one", "two"],
    pipeline: "quick",
  });
  root.fire("card-one", "click");
  await vi.advanceTimersByTimeAsync(0);
  expect(request).toHaveBeenCalledWith("requirements.open", {
    ...project,
    id: "one",
  });
  page.close();
});
it("updates the count and frame when a worker waits and pages Done without losing the total", async () => {
  const { root, page } = await open("de", work);
  await vi.advanceTimersByTimeAsync(0);
  page.live({
    current: () => ({
      kind: "live",
      workers: {
        kind: "workers",
        workers: [
          {
            story: "one",
            terminal: "term",
            step: "build",
            state: "waiting",
            agent: "worker",
          },
        ],
      },
      agents: { kind: "agents", agents: [] },
    }),
    sessions: () => null,
    stop: vi.fn(),
  });
  expect(root.byKey("open").text).toContain("1 braucht dich");
  root.byKey("open").press();
  expect(root.find((node) => node.className.includes("b-wait")).text).toContain(
    "Agent wartet",
  );
  page.update({
    ...work,
    items: Array.from({ length: 22 }, (_, n) => ({
      ...story,
      id: String(n),
      delivery: "verified",
      delivered: true,
    })),
    board: {
      debts: [],
      pipelines: {},
      deliveredAt: Object.fromEntries(
        Array.from({ length: 22 }, (_, n) => [
          String(n),
          n === 21 ? "2020-01-01T00:00:00Z" : new Date().toISOString(),
        ]),
      ),
    },
  });
  expect(root.byKey("done").text).toContain("Fertig21");
  root.byKey("done").press();
  expect(
    root.descendants().filter((node) => node.tag === "article"),
  ).toHaveLength(20);
  root.byKey("older").press();
  expect(
    root.descendants().filter((node) => node.tag === "article"),
  ).toHaveLength(21);
  const period = root.byKey("period") as unknown as HTMLSelectElement;
  period.value = "all";
  period.onchange?.(new Event("change"));
  expect(root.byKey("done").text).toContain("Fertig22");
  page.close();
});
it("reads its data out of sight once, so that turning to it shows the cards at once", async () => {
  const { root, page } = await open("en", work, undefined, true);
  await vi.advanceTimersByTimeAsync(20000);
  expect(
    request.mock.calls.filter(([method]) => method === "runs.board"),
  ).toHaveLength(1);
  root.hidden = false;
  page.enter();
  expect(root.byKey("open").text).toContain("Open2");
  page.close();
});
it("marks a bug with its named icon and offers the period of Done beside the other filters", async () => {
  const { root, page } = await open("en", {
    ...work,
    items: [{ ...story, type: "bug" }],
  });
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  const card = root.find((node) => node.tag === "article");
  expect(
    card.find((node) => node.getAttribute("aria-label") === "Bug").title,
  ).toBe("Bug");
  const filters = root.find((node) =>
    node.children.includes(root.byKey("scope")),
  );
  expect(filters.children.includes(root.byKey("period"))).toBe(true);
  page.close();
});
it("lists the features of an epic as a group under it", async () => {
  const { root, page } = await open("en", {
    ...work,
    items: [
      { ...story, id: "epic", type: "epic", title: "Epic" },
      { ...story, id: "inside", type: "feature", parent: "epic" },
      { ...story, id: "alone", type: "feature" },
      story,
    ],
  });
  await vi.advanceTimersByTimeAsync(0);
  const values = (node: BoardElement | Element) =>
    node.children.flatMap((child) =>
      child instanceof Element
        ? []
        : [(child as unknown as { value: string }).value],
    );
  const scope = root.byKey("scope");
  const group = scope.find((node) => node.tag === "optgroup");
  expect(group.getAttribute("label")).toBe("Epic");
  expect(values(group)).toEqual(["epic", "inside"]);
  expect(values(scope)).toEqual(["alone"]);
  page.close();
});
it("shows loading, a retryable failure and the operator in an empty board", async () => {
  request.mockResolvedValueOnce({ kind: "error", cause: "offline" });
  const { root, page } = await open("en", { ...work, items: [] });
  expect(root.text).toContain("Reading the board");
  await vi.advanceTimersByTimeAsync(0);
  expect(root.text).toContain("offline");
  root.find((node) => node.text === "Read again").press();
  await vi.advanceTimersByTimeAsync(1600);
  expect(root.text).toContain("No stories or bugs yet");
  expect(root.text).toContain("Operator");
  page.close();
});
it("keeps a pipeline chosen while the details are still opening", async () => {
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  let opened = (_: unknown) => {};
  request.mockReturnValueOnce(
    new Promise((resolve) => {
      opened = resolve;
    }),
  );
  root.fire("card-two", "click");
  root.byKey("pipe-one").press();
  root.byKey("one-quick").press();
  opened({ kind: "done" });
  await vi.advanceTimersByTimeAsync(0);
  expect(request).toHaveBeenCalledWith("requirements.pipeline", {
    ...project,
    ids: ["one"],
    pipeline: "quick",
  });
  page.close();
});
it("frames a run of several items in the order it works them", async () => {
  request.mockResolvedValueOnce({
    kind: "runs",
    runs: [
      {
        runId: "r",
        items: ["two", "one"],
        pipeline: "quick",
        worktree: true,
        coordinator: "c",
        started: "2026-12-01T10:00:00Z",
        merged: false,
        now: {
          kind: "known",
          coordinatorClosed: false,
          tasks: [
            {
              taskId: "a",
              title: "two build",
              worker: null,
              state: "completed",
            },
            { taskId: "b", title: "one build", worker: "w", state: "open" },
          ],
        },
        starts: {},
        unmet: [],
      },
    ],
  });
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  const group = root.find((node) => node.className === "b-group");
  expect(group.text).toContain("2 of 2");
  expect(
    group
      .descendants()
      .map((node) => node.dataset.key)
      .filter((key) => key?.startsWith("card-")),
  ).toEqual(["card-two", "card-one"]);
  page.close();
});

const moveRight = {
  key: "ArrowRight",
  shiftKey: true,
  preventDefault: vi.fn(),
};
const startsSent = () =>
  request.mock.calls.filter(([method]) => method === "runs.start");
const notice = (root: BoardElement) =>
  root.find((node) => node.getAttribute("role") === "status").text;
/** Answers `answers` by method, else as the project without runs does. */
function answering(answers: Record<string, unknown>) {
  const usual = request.getMockImplementation();
  if (!usual) throw new Error("The request mock has no implementation");
  request.mockImplementation(async (method) =>
    Object.hasOwn(answers, method) ? answers[method] : usual(method),
  );
  return () => request.mockImplementation(usual);
}
const finishedRun = {
  runId: "r",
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

it("starts a card by keyboard only after five seconds", async () => {
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  root.fire("card-one", "keydown", moveRight);
  expect(notice(root)).toBe("Starts with default");
  const undo = root.byKey("undo-one");
  await vi.advanceTimersByTimeAsync(4000);
  expect(root.text).toContain("Starts in 1 s");
  expect(root.byKey("undo-one")).toBe(undo);
  expect(startsSent()).toEqual([]);
  await vi.advanceTimersByTimeAsync(1000);
  expect(startsSent()[0]).toEqual([
    "runs.start",
    expect.objectContaining({
      items: ["one"],
      pipeline: "default",
      worktree: true,
    }),
    expect.anything(),
  ]);
  page.close();
});
it("starts a card that still counts down when the host removes the editor, but none that waits for its pipeline", async () => {
  const board = { debts: [], pipelines: { two: "quick" }, deliveredAt: {} };
  const items = [...work.items, { ...story, id: "three", title: "Three" }];
  const { root, page } = await open("en", { ...work, items, board });
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  root.fire("card-three", "keydown", moveRight);
  for (const id of ["one", "two"])
    root.fire(`card-${id}`, "keydown", { key: " ", preventDefault: vi.fn() });
  root.fire("card-one", "keydown", moveRight);
  const hidden = vi
    .mocked(addEventListener)
    .mock.calls.find(([type]) => type === "pagehide")?.[1] as () => void;
  hidden();
  page.close();
  await vi.advanceTimersByTimeAsync(10000);
  expect(startsSent().map(([, input]) => input)).toEqual([
    expect.objectContaining({ items: ["three"], pipeline: "default" }),
  ]);
});
it("undoes a start without asking for a run", async () => {
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  root.fire("card-one", "keydown", moveRight);
  await vi.advanceTimersByTimeAsync(4000);
  root.byKey("undo-one").press();
  await vi.advanceTimersByTimeAsync(10000);
  expect(startsSent()).toEqual([]);
  expect(root.byKey("open").text).toContain("2");
  page.close();
});
it("asks a mixed group once for its pipeline and leaves the items unchanged", async () => {
  const board = { debts: [], pipelines: { two: "quick" }, deliveredAt: {} };
  const { root, page } = await open("en", { ...work, board });
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  for (const id of ["one", "two"])
    root.fire(`card-${id}`, "keydown", { key: " ", preventDefault: vi.fn() });
  root.fire("card-one", "keydown", moveRight);
  const frame = root.find((node) => node.className === "b-group");
  expect(frame.text).toContain("Which pipeline for this group?");
  root.byKey("choose-one-quick").press();
  await vi.advanceTimersByTimeAsync(5000);
  expect(startsSent().map(([, input]) => input)).toEqual([
    expect.objectContaining({ items: ["one", "two"], pipeline: "quick" }),
  ]);
  expect(request).not.toHaveBeenCalledWith(
    "requirements.pipeline",
    expect.anything(),
  );
  page.close();
});
it("puts the card back with the cause of a failed start", async () => {
  const restore = answering({
    "runs.start": { kind: "refused", cause: "Branch run/one exists." },
  });
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  root.fire("card-two", "keydown", moveRight);
  await vi.advanceTimersByTimeAsync(5000);
  expect(root.byKey("open").text).toContain("2");
  expect(root.text).toContain("Not started: Branch run/one exists.");
  expect(
    root
      .descendants()
      .filter((node) => node.className === "b-title")
      .map((node) => node.dataset.key),
  ).toEqual(["card-two", "card-one"]);
  restore();
  page.close();
});
it("opens a talk for a ready-for-human card, which stays in Open", async () => {
  const host = { reload: vi.fn(), talk: vi.fn() };
  const items = [{ ...story, disposition: "ready-for-human" as const }];
  const { root, page } = await open("en", { ...work, items }, host);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  root.fire("card-one", "keydown", moveRight);
  expect(host.talk).toHaveBeenCalledWith(
    expect.objectContaining({ id: "one", talk: "ready-for-human" }),
    expect.anything(),
  );
  await vi.advanceTimersByTimeAsync(6000);
  expect(startsSent()).toEqual([]);
  expect(root.byKey("open").text).toContain("1");
  page.close();
});
it("says before the release what a drop does or why it is refused, shows hole and place in the card's size, and starts a dropped card", async () => {
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  root.byKey("open").press();
  const card = root.find((node) => node.tag === "article");
  const done = root
    .descendants()
    .filter((node) => node.className === "b-lane")[2];
  if (!done) throw new Error("Missing the lane Done");
  const fire = (node: Element, type: string, event: object) =>
    (node.events.get(type) as (event: object) => void)(event);
  Object.assign(card, { offsetHeight: 96 });
  fire(card, "dragstart", { dataTransfer: null });
  expect(card.dataset).toHaveProperty("lifted");
  fire(card, "dragend", {});
  expect(card.dataset).not.toHaveProperty("lifted");
  fire(card, "dragstart", { dataTransfer: null });
  const preventDefault = vi.fn();
  const hintOf = (lane: Element) =>
    lane.find((node) => node.className.startsWith("b-hint"));
  fire(done, "dragover", { preventDefault });
  expect(done.text).toContain("Only finished runs go to Done");
  expect(hintOf(done).style.minHeight).toBe("");
  expect(preventDefault).not.toHaveBeenCalled();
  const active = root
    .descendants()
    .filter((node) => node.className === "b-lane")[1];
  if (!active) throw new Error("Missing the lane In progress");
  fire(active, "dragover", { preventDefault });
  expect(active.text).toContain("Starts with default");
  expect(hintOf(active).style.minHeight).toBe("96px");
  expect(notice(root)).toBe("");
  fire(active, "drop", { preventDefault });
  expect(hintOf(active).hidden).toBe(true);
  expect(root.byKey("undo-one").text).toBe("Undo");
  root.byKey("undo-one").press();
  expect(notice(root)).toBe("Start cancelled. Back in Open.");
  await vi.advanceTimersByTimeAsync(5000);
  expect(notice(root)).toBe("");
  page.close();
});
it("merges a finished group as a whole and keeps it with the files of a conflict", async () => {
  const restore = answering({
    "runs.board": { kind: "runs", runs: [finishedRun] },
    "runs.merge": {
      kind: "conflict",
      branch: "run/r",
      base: "main",
      files: ["print.css"],
    },
  });
  const { root, page } = await open("en", work);
  await vi.advanceTimersByTimeAsync(0);
  const reason = root.find((node) => node.className === "b-reason");
  expect(reason.text).toBe("Merge missing");
  expect(reason.find((node) => node.tag === "svg")).toBeDefined();
  root.fire("card-two", "keydown", moveRight);
  await vi.advanceTimersByTimeAsync(0);
  expect(
    request.mock.calls.filter(([method]) => method === "runs.merge"),
  ).toEqual([["runs.merge", { ...project, runId: "r" }]]);
  expect(notice(root)).toContain("print.css");
  expect(root.find((node) => node.className === "b-group").text).toContain(
    "print.css",
  );
  restore();
  page.close();
});
