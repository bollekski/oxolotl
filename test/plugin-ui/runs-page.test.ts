import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import { connect } from "../../src/host/plugin-ui/frame.ts";
import type {
  ComposeDraft,
  RunNowAnswer,
  RunsList,
  RunsStarted,
} from "../../src/host/ui-facade.contract/index.ts";

class RunElement {
  hidden = false;
  disabled = false;
  title = "";
  readonly dataset: Record<string, string> = {};
  readonly attributes = new Map<string, string>();
  readonly children: (RunElement | string)[] = [];
  className = "";
  readonly events = new Map<string, (event: unknown) => void>();
  scrollTop = 0;
  offsetHeight = 0;
  readonly style: Record<string, string> = {};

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

  replaceChildren(...children: (RunElement | string)[]): void {
    this.children.length = 0;
    this.append(...children);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  addEventListener(name: string, handler: (event: unknown) => void): void {
    this.events.set(name, handler);
  }

  contains(node: unknown): boolean {
    return Array.from(this.descendants()).some((own) => own === node);
  }

  /** The pages look nodes up by their `data-key` or by one class. */
  querySelector(selector: string): RunElement | null {
    const key = /^\[data-key="(.+)"\]$/.exec(selector)?.[1];
    if (key !== undefined) return byKey(this, key) ?? null;
    return this.querySelectorAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): RunElement[] {
    const classes = selector.split(",").map((part) => {
      const name = /^\.([\w-]+)$/.exec(part)?.[1];
      if (name === undefined)
        throw new Error(`Unexpected selector ${selector}`);
      return name;
    });
    return Array.from(this.descendants()).filter((node) =>
      classes.some((name) => node.className.split(" ").includes(name)),
    );
  }

  focus(): void {
    Object.assign(document, { activeElement: this });
  }

  press(): void {
    if (this.disabled) return;
    this.focus();
    this.events.get("click")?.({});
  }

  *descendants(): Iterable<RunElement> {
    for (const child of this.children) {
      if (typeof child === "string") continue;
      yield child;
      yield* child.descendants();
    }
  }
}

function byKey(root: RunElement, key: string): RunElement | undefined {
  return Array.from(root.descendants()).find(
    (node) => node.dataset.key === key,
  );
}

const request = vi.fn();
const points = vi.fn();
const actions = vi.fn();
const list = vi.fn<() => Promise<RunsList>>();
const status = vi.fn<(runId: string) => Promise<RunNowAnswer>>();
const stopped = {
  kind: "known",
  coordinatorClosed: true,
  tasks: [],
} satisfies RunNowAnswer;

beforeEach(() => {
  vi.useFakeTimers();
  actions.mockReset().mockResolvedValue({ kind: "actions", actions: [] });
  points.mockReset().mockResolvedValue({ kind: "points", points: [] });
  list.mockReset();
  status.mockReset().mockResolvedValue(stopped);
  request.mockReset().mockImplementation((name, input) => {
    if (name === "runs.list") return list();
    if (name === "runs.actions") return actions(input.runId);
    if (name === "runs.points") return points(input.runId);
    if (name === "runs.now") return status(input.runId);
    throw new Error(`Unexpected request ${name}`);
  });
  setLanguage("en");
  vi.stubGlobal("HTMLElement", RunElement);
  vi.stubGlobal("HTMLInputElement", class {});
  vi.stubGlobal("HTMLSelectElement", class {});
  vi.stubGlobal("Option", RunElement);
  vi.stubGlobal("CSS", { escape: (text: string) => text });
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => {
    queueMicrotask(() => draw(performance.now()));
  });
  vi.stubGlobal("document", {
    activeElement: null,
    createElement: () => new RunElement(),
    createElementNS: () => new RunElement(),
    addEventListener: vi.fn(),
  });
});

function setLanguage(locale: string) {
  connect({
    identity: orca,
    locale,
    request,
    on: vi.fn(),
    onWorkspace: vi.fn(),
    followFontSize: vi.fn(),
    theme: "",
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function hiddenRuns(kept: ComposeDraft | null = null) {
  const { mountRuns } = await import("../../src/host/plugin-ui/runs/page.ts");
  const root = new RunElement();
  root.hidden = true;
  const choose = vi.fn();
  const showCount = vi.fn();
  let draft = kept;
  const page = mountRuns(root as unknown as HTMLElement, {
    project: { project: "/project" },
    run: "older",
    choose,
    showCount,
    compose: {
      last: () => null,
      keep: vi.fn(),
      draft: () => draft,
      keepDraft: (next) => {
        draft = next;
      },
    },
  });
  const enter = () => {
    root.hidden = false;
    page.enter();
  };
  return { root, choose, showCount, page, enter, draft: () => draft };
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

describe("loading the Runs page", () => {
  it.each([
    ["en", "Choice to confirm", "Action for you", "Reason: faster"],
    ["de", "Entscheidung zum Bestätigen", "Aufgabe für dich", "Grund: faster"],
  ])(
    "shows points of the chosen ended run in %s",
    async (locale, choice, action, reason) => {
      setLanguage(locale);
      list.mockResolvedValue(listed("newest", "older"));
      points.mockResolvedValue({
        kind: "points",
        points: [
          {
            kind: "choice",
            text: "Use cache",
            reason: "faster",
            item: "042-cache",
            step: "fix-1",
            run: "older",
          },
          {
            kind: "action",
            text: "Check size",
            reason: "disk limit",
            item: "042-cache",
            step: "build",
            run: "older",
          },
        ],
      });
      const { root, page, enter } = await hiddenRuns();
      enter();
      await vi.advanceTimersByTimeAsync(1);
      expect(points).toHaveBeenCalledExactlyOnceWith("older");
      for (const text of [
        choice,
        action,
        reason,
        "Use cache",
        "Check size",
        "disk limit",
        "042-cache · fix-1",
      ])
        expect(root.textContent).toContain(text);
      page.close();
    },
  );

  it.each([
    [
      "en",
      "Running",
      "Succeeded",
      "Failed",
      "Exit code 13",
      "Aborted",
      "Wait exceeded",
    ],
    [
      "de",
      "Läuft",
      "Erfolgreich",
      "Fehlgeschlagen",
      "Exit-Code 13",
      "Abgebrochen",
      "Wartezeit überschritten",
    ],
  ])(
    "shows every action outcome for the selected ended run in %s",
    async (locale, ...labels) => {
      setLanguage(locale);
      list.mockResolvedValue(listed("newest", "older"));
      actions.mockResolvedValue({
        kind: "actions",
        actions: [
          ...[
            { status: "running" },
            { status: "succeeded" },
            { status: "failed", exitCode: 13, output: "production refused" },
            { status: "aborted" },
            { status: "wait_exceeded" },
          ].map((entry) => ({
            ...entry,
            event: { event: "step.ended", item: "010-login", step: "build" },
            action: { command: "./announce.sh" },
          })),
          {
            event: { event: "run.ended" },
            action: { agent: "codex", prompt: "/publish" },
            status: "failed",
            exitCode: null,
            output: "publish refused",
          },
        ],
      });
      const { root, page, enter } = await hiddenRuns();
      enter();
      await vi.advanceTimersByTimeAsync(1);
      expect(actions).toHaveBeenCalledExactlyOnceWith("older");
      for (const label of [
        ...labels,
        "production refused",
        "step.ended · 010-login · build",
        "./announce.sh",
        "codex · /publish",
        "publish refused",
      ])
        expect(root.textContent).toContain(label);
      page.close();
    },
  );

  it("refreshes the selected run's actions after it ended and shows a read error there", async () => {
    list.mockResolvedValue(listed("older"));
    const { root, page, enter } = await hiddenRuns();
    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.textContent).toContain("No hooks have started an action");
    actions.mockResolvedValue({
      kind: "error",
      cause: "Cannot read action.json",
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(root.textContent).toContain("Cannot read action.json");
    expect(root.textContent).not.toContain("No hooks have started an action");
    page.close();
  });

  it("shows a failed read in place of the empty state", async () => {
    list.mockResolvedValue(listed("older"));
    const { root, page, enter } = await hiddenRuns();
    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.textContent).toContain("No worker has recorded");
    points.mockResolvedValue({
      kind: "error",
      cause: "Damaged point in older",
    });
    page.reload();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.textContent).toContain("Damaged point in older");
    expect(root.textContent).not.toContain("No worker has recorded");
    page.close();
  });

  it("counts the indexed runs while hidden without reading their statuses", async () => {
    list
      .mockResolvedValueOnce(listed("newest", "older"))
      .mockResolvedValueOnce(listed());
    const { page, showCount } = await hiddenRuns();
    page.refreshCount();
    await vi.advanceTimersByTimeAsync(1);
    expect(showCount).toHaveBeenLastCalledWith(2);
    expect(status).not.toHaveBeenCalled();
    page.refreshCount();
    await vi.advanceTimersByTimeAsync(1);
    expect(showCount).toHaveBeenLastCalledWith(0);
    page.close();
  });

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
    expect(root.textContent).toContain("older");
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
    expect(status.mock.calls).toEqual([
      ["older"],
      ["latest"],
      ["older"],
      ["started"],
    ]);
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

  it("draws the list and selected detail before the statuses and updates each row in place", async () => {
    const newest = Promise.withResolvers<RunNowAnswer>();
    const older = Promise.withResolvers<RunNowAnswer>();
    const third = Promise.withResolvers<RunNowAnswer>();
    list.mockResolvedValue(listed("newest", "older", "third"));
    status
      .mockReturnValueOnce(newest.promise)
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(third.promise);
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(status.mock.calls).toEqual([["newest"], ["older"], ["third"]]);
    expect(rows(root).map((row) => row.dataset.key)).toEqual([
      "run:newest",
      "run:older",
      "run:third",
    ]);
    expect(
      rows(root).every((row) =>
        row.textContent.includes("Reading run status …"),
      ),
    ).toBe(true);
    expect(root.textContent).toContain("Reading tasks …");

    third.resolve(stopped);
    newest.reject(new Error("worker unavailable for this run"));
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "third")).toBe("stopped");
    expect(rowState(root, "newest")).toBe("Orca unreadable");
    expect(rowState(root, "older")).toBe("Reading run status …");
    expect(root.textContent).toContain("Reading tasks …");

    older.resolve({
      kind: "known",
      coordinatorClosed: false,
      tasks: [
        { taskId: "task", title: "older verify", state: "open", worker: null },
      ],
    });
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "older")).toBe("running");
    expect(root.textContent).toContain("older · verify");
    expect(root.textContent).not.toContain("Reading tasks …");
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

  it("polls changing statuses without reloading the list and sends nothing while hidden", async () => {
    list.mockResolvedValue(listed("closed", "older", "unreadable", "gone"));
    status.mockImplementation(async (id) => {
      if (id === "older") return { ...stopped, coordinatorClosed: false };
      if (id === "unreadable") return { kind: "unreadable", cause: "offline" };
      if (id === "gone") return { kind: "unknown" };
      return stopped;
    });
    const { root, page, enter } = await hiddenRuns();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(rowState(root, "unreadable")).toBe("Orca unreadable");
    status.mockClear();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(status.mock.calls).toEqual([["older"], ["unreadable"]]);
    expect(list).toHaveBeenCalledTimes(1);

    request.mockClear();
    root.hidden = true;
    page.reload();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(request).not.toHaveBeenCalled();

    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(list).toHaveBeenCalledTimes(2);
    page.close();
  });

  it("reads every row again after a failed list, also a run known stopped", async () => {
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
    expect(status.mock.calls).toEqual([["open"], ["closed"]]);
    expect(rowState(root, "closed")).toBe("stopped");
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

const running = {
  kind: "known",
  coordinatorClosed: false,
  tasks: [
    { taskId: "1", title: "older build", state: "completed", worker: null },
    { taskId: "2", title: "older verify", state: "open", worker: "term_v" },
    { taskId: "3", title: "older fix-1", state: "open", worker: null },
  ],
} satisfies RunNowAnswer;

/** The groups as the page shows them: each head with its count, then the runs of its cards. */
function groups(root: RunElement): [string, string[]][] {
  return Array.from(root.descendants())
    .filter((node) => node.className === "a-run-group")
    .map((group) => {
      const [head] = group.children;
      if (!(head instanceof RunElement)) throw new Error("a group has a head");
      return [head.textContent, rows(group).map((r) => r.dataset.key ?? "")];
    });
}

describe("the list and the run beside it", () => {
  it.each([
    ["en", "In progress", "Finished", "older · verify · 1 of 3 done"],
    ["de", "In Arbeit", "Abgeschlossen", "older · verify · 1 von 3 fertig"],
  ])(
    "moves a run that ends to the lower group without reading the list again, in %s",
    async (locale, upper, lower, progress) => {
      setLanguage(locale);
      list.mockResolvedValue(listed("newest", "older", "third"));
      status.mockImplementation(async (id) =>
        id === "older" ? running : stopped,
      );
      const { root, page, enter } = await hiddenRuns();
      enter();
      await vi.advanceTimersByTimeAsync(1);
      expect(groups(root)).toEqual([
        [`${upper}1`, ["run:older"]],
        [`${lower}2`, ["run:newest", "run:third"]],
      ]);
      expect(byKey(root, "run:older")?.textContent).toContain(progress);

      status.mockResolvedValue(stopped);
      await vi.advanceTimersByTimeAsync(5_000);
      expect(groups(root)).toEqual([
        [`${upper}0`, []],
        [`${lower}3`, ["run:newest", "run:older", "run:third"]],
      ]);
      expect(list).toHaveBeenCalledTimes(1);
      page.close();
    },
  );

  it.each([
    [
      "the button beside the list",
      (root: RunElement) => byKey(root, "run-close")?.press(),
    ],
    [
      "the way back in its place",
      (root: RunElement) => byKey(root, "run-back")?.press(),
    ],
    [
      "Escape",
      (root: RunElement) => {
        const [page] = root.children;
        if (!(page instanceof RunElement)) throw new Error("no page");
        page.events.get("keydown")?.({ key: "Escape", preventDefault() {} });
      },
    ],
  ])(
    "opens a run with the focus on its title and returns to its card by %s",
    async (_, leave) => {
      list.mockResolvedValue(listed("newest", "older"));
      const { root, choose, page, enter } = await hiddenRuns();
      enter();
      await vi.advanceTimersByTimeAsync(1);

      byKey(root, "run:newest")?.press();
      await vi.advanceTimersByTimeAsync(1);
      expect(currentRun(root)).toBe("run:newest");
      expect(document.activeElement).toBe(byKey(root, "run-title"));

      leave(root);
      expect(choose).toHaveBeenLastCalledWith(null);
      expect(currentRun(root)).toBeUndefined();
      expect(byKey(root, "run-title")).toBeUndefined();
      expect(document.activeElement).toBe(byKey(root, "run:newest"));
      page.close();
    },
  );

  it("shows the list alone when the run that was open is no longer listed", async () => {
    list.mockResolvedValue(listed("newest"));
    const { root, page, enter } = await hiddenRuns();
    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(rows(root)).toHaveLength(1);
    expect(byKey(root, "run-title")).toBeUndefined();
    page.close();
  });

  it("keeps the scroll positions and the focus when a poll brings news", async () => {
    list.mockResolvedValue(listed("older"));
    status.mockResolvedValueOnce(running).mockResolvedValue(stopped);
    const { root, page, enter } = await hiddenRuns();
    const pane = (name: string) =>
      Array.from(root.descendants()).find((node) => node.className === name);
    enter();
    await vi.advanceTimersByTimeAsync(1);
    Object.assign(pane("a-run-list") ?? {}, { scrollTop: 40 });
    Object.assign(pane("a-run-pane") ?? {}, { scrollTop: 90 });
    byKey(root, "run:older")?.focus();

    await vi.advanceTimersByTimeAsync(5_000);
    expect(rowState(root, "older")).toBe("stopped");
    expect(pane("a-run-list")?.scrollTop).toBe(40);
    expect(pane("a-run-pane")?.scrollTop).toBe(90);
    expect(document.activeElement).toBe(byKey(root, "run:older"));
    page.close();
  });

  it("offers to compose a run while none exists, and to read again after a failure", async () => {
    list
      .mockResolvedValueOnce(listed())
      .mockResolvedValueOnce({ kind: "error", cause: "Index is damaged." })
      .mockResolvedValueOnce(listed("older"));
    const { root, page, enter } = await hiddenRuns();
    expect(root.textContent).toContain("Reading runs …");
    enter();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.textContent).toContain("No run in this project yet.");
    expect(byKey(root, "compose-empty")?.textContent).toBe("Compose run");

    page.reload();
    await vi.advanceTimersByTimeAsync(1);
    expect(root.textContent).toContain(
      "Index is damaged.Fix the cause, then read again.",
    );
    byKey(root, "read-again")?.press();
    expect(byKey(root, "read-again")?.attributes.get("aria-busy")).toBe("true");
    await vi.advanceTimersByTimeAsync(1);
    expect(rows(root)).toHaveLength(1);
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

describe("composing a run in place of the list", () => {
  const unfinished: ComposeDraft = {
    run: {
      ids: ["010", "020"],
      off: {},
      max: "",
      pipeline: "default",
      worktree: true,
      parallel: true,
      setups: {},
    },
    worktreeSetting: true,
    query: "",
    shown: true,
  };
  let worktreeSetting: boolean;
  const start = vi.fn<(input: unknown) => Promise<RunsStarted>>();

  beforeEach(() => {
    list.mockResolvedValue(listed("older"));
    start.mockReset();
    worktreeSetting = true;
    const runsPage = request.getMockImplementation();
    const own = { agent: "claude", model: null, effort: null };
    const item = (id: string, title: string) => ({
      id,
      title,
      type: "story",
      parent: null,
      blocked: false,
      due: null,
    });
    request.mockImplementation(async (name, input) => {
      switch (name) {
        case "runs.offer":
          return {
            kind: "offer",
            worktree: worktreeSetting,
            items: [item("010", "Cart"), item("020", "Pay")],
            pipelines: ["default"],
            agents: { kind: "agents", agents: [] },
          };
        case "runs.check":
          return {
            kind: "checks",
            pipeline: {
              kind: "ok",
              steps: [{ id: "build", kind: "build", first: true, ...own }],
              fix: { id: "fix", ...own },
            },
            items: input.items.map((id: string) => ({ id, obstacle: null })),
          };
        case "runs.preview":
          return {
            kind: "preview",
            runs: input.items.map((id: string) => ({
              items: [id],
              place: { kind: "worktree", branch: `run/${id}` },
            })),
          };
        case "runs.start":
          return start(input);
        default:
          return runsPage?.(name, input);
      }
    });
  });

  /** The Runs page on the unfinished run, with its start conditions checked. */
  async function composing() {
    const runs = await hiddenRuns(unfinished);
    runs.enter();
    await vi.advanceTimersByTimeAsync(300);
    const [listPage, composePage] = runs.root.children;
    if (!(listPage instanceof RunElement && composePage instanceof RunElement))
      throw new Error("the Runs page holds the list and the composition");
    const press = (key: string) => byKey(runs.root, key)?.press();
    return { ...runs, listPage, composePage, press };
  }

  it("opens the unfinished run again with the runs it starts", async () => {
    const { page, listPage, composePage } = await composing();
    expect([listPage.hidden, composePage.hidden]).toEqual([true, false]);
    expect(composePage.querySelector(".a-starts")?.textContent).toContain(
      "2 runs side by side",
    );
    expect(composePage.querySelector(".a-starts")?.textContent).toContain(
      "run/020",
    );
    page.close();
  });

  it.each([
    ["the way back keeps", "back", { ...unfinished, shown: false }],
    ["Cancel discards", "cancel", null],
  ])("returns to the list: %s the selection", async (_, key, kept) => {
    const { page, listPage, composePage, press, draft } = await composing();
    press(key);
    expect([listPage.hidden, composePage.hidden]).toEqual([false, true]);
    expect(draft()).toEqual(kept);
    page.close();
  });

  it("opens the unfinished run with a worktree setting changed since", async () => {
    worktreeSetting = false;
    const { page, draft } = await composing();
    expect(draft()).toEqual({
      ...unfinished,
      run: { ...unfinished.run, worktree: false },
      worktreeSetting: false,
    });
    page.close();
  });

  it("keeps the selection after a failed start and names the cause", async () => {
    start.mockResolvedValue({ kind: "refused", cause: "Not committed: 010" });
    const { page, composePage, press, draft } = await composing();
    press("start");
    await vi.advanceTimersByTimeAsync(300);
    expect(composePage.hidden).toBe(false);
    expect(composePage.textContent).toContain("Start failedNot committed: 010");
    expect(draft()).toEqual(unfinished);
    page.close();
  });

  it("holds the page while the start is out, then shows the run that started", async () => {
    const answer = Promise.withResolvers<RunsStarted>();
    start.mockReturnValue(answer.promise);
    const { root, page, listPage, composePage, press, draft } =
      await composing();
    press("start");
    press("start");
    press("back");
    expect(composePage.hidden).toBe(false);
    expect(byKey(root, "start")?.textContent).toBe("Starting …");
    expect(start).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ items: ["010", "020"], parallel: true }),
    );

    list.mockResolvedValue(listed("started", "older"));
    answer.resolve({ kind: "started", runId: "started" });
    await vi.advanceTimersByTimeAsync(1);
    expect([listPage.hidden, composePage.hidden]).toEqual([false, true]);
    expect(currentRun(root)).toBe("run:started");
    expect(draft()).toBeNull();
    page.close();
  });
});
