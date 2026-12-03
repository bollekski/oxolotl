import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  RunNowAnswer,
  RunsList,
} from "../../src/host/plugin-worker.contract/index.ts";

class RunElement {
  hidden = false;
  title = "";
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly children: (RunElement | string)[] = [];
  private onClick: (() => void) | null = null;

  get offsetParent(): RunElement | null {
    return this.hidden ? null : this;
  }

  get textContent(): string {
    return this.children
      .map((child) => (typeof child === "string" ? child : child.textContent))
      .join("");
  }

  set textContent(text: string) {
    this.children.length = 0;
    this.append(text);
  }

  append(...children: (RunElement | string)[]): void {
    this.children.push(...children);
  }

  replaceChildren(...children: RunElement[]): void {
    this.children.length = 0;
    this.append(...children);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  addEventListener(type: string, handler: () => void): void {
    if (type === "click") this.onClick = handler;
  }

  click(): void {
    this.onClick?.();
  }

  *descendants(): Iterable<RunElement> {
    for (const child of this.children) {
      if (typeof child === "string") continue;
      yield child;
      yield* child.descendants();
    }
  }
}

const request = vi.fn();
const list = vi.fn<() => Promise<RunsList>>();
const status = vi.fn<(runId: string) => Promise<RunNowAnswer>>();
const stopped = {
  kind: "known",
  coordinatorClosed: true,
  tasks: [],
} satisfies RunNowAnswer;

beforeEach(() => {
  vi.useFakeTimers();
  list.mockReset();
  status.mockReset().mockResolvedValue(stopped);
  request.mockReset().mockImplementation((name, input) => {
    if (name === "runs.list") return list();
    if (name === "runs.now") return status(input.runId);
    throw new Error(`Unexpected request ${name}`);
  });
  vi.stubGlobal("orca", { locale: "en", plugin: { request } });
  vi.stubGlobal("HTMLElement", RunElement);
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
    queueMicrotask(() => draw(performance.now()));
  });
  vi.stubGlobal("document", {
    activeElement: null,
    createElement: () => new RunElement(),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function hiddenRuns() {
  const { mountRuns } = await import("../../src/host/plugin-ui/runs/page.ts");
  const root = new RunElement();
  root.hidden = true;
  const choose = vi.fn();
  const page = mountRuns(root as unknown as HTMLElement, {
    project: { project: "/project" },
    run: "older",
    choose,
    compose: {
      last: () => null,
      keep: vi.fn(),
      draft: () => null,
      keepDraft: vi.fn(),
    },
  });
  const enter = () => {
    root.hidden = false;
    page.enter();
  };
  return { root, choose, page, enter };
}

function listed(...ids: string[]): RunsList {
  return {
    kind: "runs",
    titles: {},
    titlesError: null,
    runs: ids.map((runId) => ({
      runId,
      items: [runId],
      pipeline: "default",
      coordinator: `term_${runId}`,
      started: "2026-11-25T09:00:00.000Z",
      merged: false,
      worktree: false,
    })),
  };
}

function currentRun(root: RunElement): string | undefined {
  return Array.from(root.descendants()).find(
    (node) => node.attributes.get("aria-current") === "true",
  )?.dataset.key;
}

function rows(root: RunElement): RunElement[] {
  return Array.from(root.descendants()).filter((node) =>
    node.dataset.key?.startsWith("run:"),
  );
}

function rowState(root: RunElement, runId: string): string | undefined {
  const row = rows(root).find((node) => node.dataset.key === `run:${runId}`);
  return row?.children
    .find((child): child is RunElement => child instanceof RunElement)
    ?.attributes.get("aria-label");
}

function pickRow(root: RunElement, runId: string): void {
  const row = rows(root).find((node) => node.dataset.key === `run:${runId}`);
  if (row === undefined) throw new Error(`Missing run row ${runId}`);
  row.click();
}

describe("loading the Runs page", () => {
  it("waits until shown and keeps the first request on returning to the tab", async () => {
    const first = Promise.withResolvers<RunsList>();
    list.mockReturnValueOnce(first.promise);
    const { root, page, enter } = await hiddenRuns();
    expect(request).not.toHaveBeenCalled();

    enter();
    root.hidden = true;
    enter();

    first.resolve(listed("older"));
    await vi.advanceTimersByTimeAsync(1);
    expect(list).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenNthCalledWith(1, "runs.list", {
      project: "/project",
    });
    expect(status).toHaveBeenCalledExactlyOnceWith("older");
    expect(currentRun(root)).toBe("run:older");
    page.close();
  });

  it("coalesces updates during a request and chooses the started run when its answer arrives", async () => {
    const first = Promise.withResolvers<RunsList>();
    list
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(listed("latest", "older"))
      .mockResolvedValueOnce(listed("latest", "started", "older"));
    const { root, choose, page, enter } = await hiddenRuns();

    enter();
    page.show("started");
    root.hidden = true;
    page.reload();
    enter();
    page.reload();
    expect(list).toHaveBeenCalledTimes(1);

    first.resolve(listed("older"));
    await vi.advanceTimersByTimeAsync(1);
    expect(list).toHaveBeenCalledTimes(2);
    expect(currentRun(root)).toBe("run:older");

    await vi.advanceTimersByTimeAsync(5_000);
    expect(list).toHaveBeenCalledTimes(3);
    expect(choose).toHaveBeenCalledWith("started");
    expect(currentRun(root)).toBe("run:started");
    expect(status.mock.calls).toEqual([["older"], ["older"], ["started"]]);
    page.close();
  });

  it("can refresh after a rejected request", async () => {
    list
      .mockRejectedValueOnce(new Error("worker unavailable"))
      .mockResolvedValueOnce(listed("older"));
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(
      Array.from(root.descendants()).some(
        (node) => node.attributes.get("role") === "alert",
      ),
    ).toBe(true);
    page.reload();
    await vi.advanceTimersByTimeAsync(1);
    expect(currentRun(root)).toBe("run:older");
    expect(list).toHaveBeenCalledTimes(2);
    page.close();
  });

  it("draws the list, loads only the selection, and ignores a late answer after a click", async () => {
    const newest = Promise.withResolvers<RunNowAnswer>();
    const older = Promise.withResolvers<RunNowAnswer>();
    list.mockResolvedValue(listed("newest", "older", "third"));
    status
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newest.promise);
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(status).toHaveBeenCalledExactlyOnceWith("older");
    expect(rows(root).map((row) => row.dataset.key)).toEqual([
      "run:newest",
      "run:older",
      "run:third",
    ]);
    expect(rowState(root, "newest")).toBeUndefined();
    expect(rowState(root, "third")).toBeUndefined();
    expect(rowState(root, "older")).toBe("Reading run status …");
    expect(root.textContent).toContain("Reading tasks …");

    pickRow(root, "newest");
    expect(status.mock.calls).toEqual([["older"], ["newest"]]);
    expect(currentRun(root)).toBe("run:newest");
    older.resolve({ kind: "unreadable", cause: "stale failure" });
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "older")).toBeUndefined();
    expect(rowState(root, "newest")).toBe("Reading run status …");
    expect(root.textContent).toContain("Reading tasks …");

    newest.resolve({
      kind: "known",
      coordinatorClosed: false,
      tasks: [
        { taskId: "task", title: "newest verify", state: "open", worker: null },
      ],
    });
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "newest")).toBe("running");
    expect(root.textContent).toContain("newest · verify");
    expect(root.textContent).not.toContain("Reading tasks …");
    pickRow(root, "older");
    await vi.advanceTimersByTimeAsync(1);
    expect(status.mock.calls).toEqual([["older"], ["newest"], ["older"]]);
    expect(rowState(root, "older")).toBe("stopped");
    page.close();
  });

  it("ignores an older status answer after a new list arrived", async () => {
    const old = Promise.withResolvers<RunNowAnswer>();
    list.mockResolvedValue(listed("older"));
    status.mockReturnValueOnce(old.promise);
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    page.reload();
    await vi.advanceTimersByTimeAsync(1);
    expect(status.mock.calls).toEqual([["older"], ["older"]]);
    expect(rowState(root, "older")).toBe("stopped");

    old.resolve({ kind: "unreadable", cause: "stale failure" });
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "older")).toBe("stopped");
    expect(root.textContent).not.toContain("stale failure");
    page.close();
  });

  it("polls only the selected run and sends nothing while hidden", async () => {
    list.mockResolvedValue(listed("closed", "older", "unreadable"));
    status.mockImplementation(async (id) => {
      if (id === "older") return { ...stopped, coordinatorClosed: false };
      if (id === "unreadable") return { kind: "unreadable", cause: "offline" };
      return stopped;
    });
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(status.mock.calls).toEqual([["older"], ["older"]]);

    pickRow(root, "unreadable");
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "unreadable")).toBe("Orca unreadable");
    status.mockClear();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(status).toHaveBeenCalledExactlyOnceWith("unreadable");
    pickRow(root, "closed");
    await vi.advanceTimersByTimeAsync(1);
    status.mockClear();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(status).not.toHaveBeenCalled();
    expect(list).toHaveBeenCalledTimes(1);

    request.mockClear();
    root.hidden = true;
    page.reload();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(request).not.toHaveBeenCalled();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(list).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenCalledExactlyOnceWith("closed");
    page.close();
  });

  it("reads only the selected run again after a failed list", async () => {
    list
      .mockResolvedValueOnce(listed("open", "closed"))
      .mockRejectedValueOnce(new Error("worker unavailable"))
      .mockResolvedValue(listed("open", "closed"));
    status.mockImplementation(async (id) =>
      id === "open" ? { ...stopped, coordinatorClosed: false } : stopped,
    );
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    page.reload();
    await vi.advanceTimersByTimeAsync(1);
    expect(rows(root)).toEqual([]);

    status.mockClear();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(list).toHaveBeenCalledTimes(3);
    expect(status).toHaveBeenCalledExactlyOnceWith("open");
    expect(rowState(root, "open")).toBe("running");
    expect(rowState(root, "closed")).toBeUndefined();
    page.close();
  });

  it("does not start status requests when the list answers while hidden", async () => {
    const index = Promise.withResolvers<RunsList>();
    list.mockReturnValueOnce(index.promise).mockResolvedValue(listed("older"));
    const { root, page, enter } = await hiddenRuns();

    enter();
    root.hidden = true;
    index.resolve(listed("older"));
    await vi.advanceTimersByTimeAsync(5_000);
    expect(status).not.toHaveBeenCalled();
    expect(list).toHaveBeenCalledTimes(1);

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(status).toHaveBeenCalledExactlyOnceWith("older");
    expect(list).toHaveBeenCalledTimes(2);
    page.close();
  });
});

it("shows the terminal button until the coordinator closes", async () => {
  list.mockResolvedValue(listed("older"));
  const finished = {
    kind: "known",
    coordinatorClosed: true,
    tasks: [
      {
        taskId: "task_1",
        title: "older build",
        state: "completed",
        worker: null,
      },
    ],
  } satisfies RunNowAnswer;
  status
    .mockResolvedValueOnce({ ...finished, coordinatorClosed: false })
    .mockResolvedValue(finished);
  const { root, page, enter } = await hiddenRuns();
  const terminalButton = () =>
    Array.from(root.descendants()).find(
      (node) => node.dataset.key === "terminal",
    );

  enter();
  await vi.advanceTimersByTimeAsync(1);
  expect(terminalButton()?.textContent).toBe("Show terminal");

  await vi.advanceTimersByTimeAsync(5_000);
  expect(terminalButton()).toBeUndefined();
  page.close();
});
