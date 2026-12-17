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
const request = vi.fn(async (method: string): Promise<unknown> => {
  if (method === "pipelines.setups") return plans;
  if (method === "runs.board") return { kind: "runs", runs: [] };
  return { kind: "done" };
});
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubGlobal("HTMLElement", BoardElement);
  vi.stubGlobal("document", {
    createElement: (tag: string) => new BoardElement(tag),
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
async function open(locale: string, data: WorkContent) {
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
  const page = mountBoard(
    root as unknown as HTMLElement,
    project,
    data,
    vi.fn(),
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
    items: Array.from({ length: 21 }, (_, n) => ({
      ...story,
      id: String(n),
      delivery: "verified",
      delivered: true,
    })),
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
