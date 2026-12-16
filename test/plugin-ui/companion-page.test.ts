import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CompanionLaunched,
  LiveWork,
  WorkspaceAgent,
} from "../../src/host/ui-facade.contract/index.ts";
import { Element } from "./fake-element.ts";

// Story companion-view/020-companion-page-orca: the page "Companion" against a fake of Orca's frame.

const project = { project: "/project" };

const agent = (terminal: string | null, title: string | null) =>
  ({
    terminal,
    title,
    agent: "codex",
    state: "working",
    focus: null,
    focusError: null,
  }) satisfies WorkspaceAgent;

const live = (
  agents: Extract<LiveWork, { kind: "live" }>["agents"],
): LiveWork => ({
  kind: "live",
  workers: { kind: "workers", workers: [] },
  agents,
});
const running = (...agents: WorkspaceAgent[]) =>
  live({ kind: "agents", agents });

/** The page opened over `sessions`, which a scenario may change before the next read. */
async function openPage(
  sessions: () => LiveWork,
  launch: () => Promise<CompanionLaunched> = async () => {
    throw new Error("the scenario starts no companion");
  },
  locale = "en",
) {
  const heard = new Map<string, () => void>();
  const request = vi.fn(async (method: string, _input: unknown) => {
    if (method === "work.live") return sessions();
    if (method === "companion.launch") return launch();
    if (method === "operator.launch")
      return { kind: "launched", terminal: "term-operator" };
    throw new Error(`the scenario sends no ${method}`);
  });
  vi.stubGlobal("orca", {
    locale,
    plugin: {
      request,
      on(event: string, handler: () => void) {
        heard.set(event, handler);
        return { dispose: () => heard.delete(event) };
      },
    },
  });
  vi.resetModules();
  await import("../../src/host/plugin-ui/binding/start.ts");
  const { mountCompanion } = await import(
    "../../src/host/plugin-ui/companion/page.ts"
  );
  const root = new Element("div");
  const page = mountCompanion(root as unknown as HTMLElement, project);
  const visible = (node: Element): Element[] =>
    node.hidden
      ? []
      : [
          node,
          ...node.children.flatMap((child) =>
            child instanceof Element ? visible(child) : [],
          ),
        ];
  const nodes = (tag: string) =>
    visible(root).filter((node) => node.tag === tag);
  return {
    root,
    page,
    request,
    radios: () => nodes("input") as (Element & { checked: boolean })[],
    button: (label: string) => {
      const found = nodes("button").find((node) => node.text === label);
      if (found === undefined) throw new Error(`No visible button ${label}`);
      return found;
    },
    buttons: () => nodes("button").map((node) => node.text),
    alerts: () =>
      visible(root)
        .filter((node) => node.attributes.get("role") === "alert")
        .map((node) => node.text),
    async enter() {
      page.enter();
      await vi.advanceTimersByTimeAsync(0);
    },
    async agentsChange() {
      heard.get("agent-state.changed")?.();
      await vi.advanceTimersByTimeAsync(5_000);
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", {
    createElement: (tag: string) => new Element(tag),
    createElementNS: (_namespace: string, tag: string) => new Element(tag),
  });
  vi.stubGlobal("HTMLInputElement", Element);
  vi.stubGlobal("requestAnimationFrame", (draw: () => void) =>
    setTimeout(draw, 16),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the page Companion", () => {
  it.each([
    [
      "en",
      [
        "reads the session's transcript and the project records",
        "costs about as much as the operator",
      ],
      "Start companion",
    ],
    [
      "de",
      [
        "das Transkript der Session und die Projektunterlagen",
        "kostet etwa so viel wie der Operator",
      ],
      "Companion starten",
    ],
  ])(
    "explains the companion and preselects the only session with a terminal in %s",
    async (locale, explained, start) => {
      const opened = await openPage(
        () => running(agent("t1", "Plan the list"), agent(null, "Hidden")),
        undefined,
        locale,
      );
      await opened.enter();

      for (const text of explained) expect(opened.root.text).toContain(text);
      expect(opened.root.text).toContain("Plan the listCodex");
      expect(opened.root.text).not.toContain("Hidden");
      expect(opened.radios().map(({ checked }) => checked)).toEqual([true]);
      expect(opened.button(start).disabled).toBe(false);
    },
  );

  it("waits for a choice between several sessions and starts beside the chosen one", async () => {
    const answer = Promise.withResolvers<CompanionLaunched>();
    const opened = await openPage(
      () => running(agent("t1", "First"), agent("t2", "Second")),
      () => answer.promise,
    );
    await opened.enter();
    expect(opened.radios().map(({ checked }) => checked)).toEqual([
      false,
      false,
    ]);
    expect(opened.button("Start companion").disabled).toBe(true);

    opened.radios()[1]?.events.get("change")?.();
    opened.button("Start companion").press();
    opened.button("Start companion").press();
    expect(opened.root.text).toContain("Starting companion …");
    expect(
      opened.button("Start companion").attributes.get("aria-disabled"),
    ).toBe("true");
    answer.resolve({ kind: "launched", beside: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(opened.root.text).not.toContain("Starting companion …");
    expect(opened.root.text).toContain(
      "Companion started in a terminal beside “Second”.",
    );
    expect(
      opened.request.mock.calls.filter(([name]) => name === "companion.launch"),
    ).toEqual([
      [
        "companion.launch",
        { project: "/project", session: "t2" },
        { timeoutMs: 120_000 },
      ],
    ]);
  });

  it("says that the companion opened in a tab of its own", async () => {
    const opened = await openPage(
      () => running(agent("t1", "First")),
      async () => ({ kind: "launched", beside: false }),
    );
    await opened.enter();
    opened.button("Start companion").press();
    await vi.advanceTimersByTimeAsync(0);

    expect(opened.root.text).toContain(
      "Companion started in a tab of its own, because Orca could not open it beside “First”.",
    );
  });

  it.each([
    {
      failure: "a refusal",
      launch: async (): Promise<CompanionLaunched> => ({
        kind: "error",
        cause: "The runner is busy.",
      }),
      told: "The runner is busy. Check in Orca whether a companion opened beside the session.",
    },
    {
      failure: "an ended session",
      launch: async (): Promise<CompanionLaunched> => ({
        kind: "session-ended",
      }),
      told: "no agent runs in it any more. Choose a running session and try again.",
    },
    {
      failure: "an unknown agent in the settings",
      launch: async (): Promise<CompanionLaunched> => ({
        kind: "setting",
        fault: {
          fault: "unknown-agent",
          setting: "companionAgent",
          value: "other",
          known: ["claude", "codex"],
        },
      }),
      told: 'The setting companionAgent is "other", expected one of claude, codex. Correct it in Orca under Settings › Plugins › oxolotl.',
    },
    {
      failure: "a broken request",
      launch: () => Promise.reject(new Error("handler failed")),
      told: "its log in Orca names the cause. Check in Orca whether",
    },
  ])(
    "names the cause and the next step after $failure and keeps the choice",
    async ({ launch, told }) => {
      const opened = await openPage(
        () => running(agent("t1", "First"), agent("t2", "Second")),
        launch,
      );
      await opened.enter();
      opened.radios()[1]?.events.get("change")?.();
      opened.button("Start companion").press();
      await vi.advanceTimersByTimeAsync(5_000);

      expect(opened.alerts()).toEqual([expect.stringContaining(told)]);
      expect(opened.radios().map(({ checked }) => checked)).toEqual([
        false,
        true,
      ]);
      expect(
        opened.button("Start companion").attributes.get("aria-disabled"),
      ).toBe("false");
    },
  );

  it("keeps the choice while the sessions cannot be read", async () => {
    let answer = running(agent("t1", "First"), agent("t2", "Second"));
    const opened = await openPage(() => answer);
    await opened.enter();
    opened.radios()[0]?.events.get("change")?.();

    answer = live({ kind: "error", cause: "Approval is missing." });
    await opened.agentsChange();
    expect(opened.alerts()).toEqual([
      "Running sessions not readableApproval is missing. Read the sessions again.",
    ]);
    expect(opened.buttons()).toEqual(["Read again"]);

    answer = running(agent("t1", "First"), agent("t2", "Second"));
    opened.button("Read again").press();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(opened.radios().map(({ checked }) => checked)).toEqual([
      true,
      false,
    ]);
  });

  it("says why no session is listed and starts the operator", async () => {
    const opened = await openPage(() => running(agent(null, "No terminal")));
    await opened.enter();

    expect(opened.root.text).toContain(
      "No agent session is open in a terminal of this project.",
    );
    expect(opened.buttons()).toEqual(["Start operator"]);
    opened.button("Start operator").press();
    await vi.advanceTimersByTimeAsync(0);
    expect(opened.request).toHaveBeenLastCalledWith(
      "operator.launch",
      { project: "/project", target: "operator" },
      { timeoutMs: 120_000 },
    );
    expect(opened.root.text).toContain("Operator started.");
  });

  it("asks for the sessions only while it is in view", async () => {
    const opened = await openPage(() => running());
    expect(opened.root.text).toContain("Reading the running sessions …");
    opened.root.hidden = true;
    await opened.agentsChange();
    expect(opened.request).not.toHaveBeenCalled();
  });
});
