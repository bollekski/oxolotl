import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorStyle } from "../../src/host/plugin-ui/style.ts";
import {
  FIRST_EDITOR_STATE,
  type ProjectSettingsView,
  parseEditorState,
} from "../../src/host/ui-facade.contract/index.ts";

class Element {
  className = "";
  title = "";
  textContent = "";
  disabled = false;
  hidden = false;
  src = "";
  value = "";
  readonly style: Record<string, string> = {};
  readonly dataset: Record<string, string> = {};
  readonly children: (Element | string)[] = [];
  readonly attributes = new Map<string, string>();
  readonly events = new Map<string, () => void>();
  readonly focus = vi.fn();
  readonly tag: string;

  constructor(tag: string) {
    this.tag = tag;
  }

  append(...children: (Element | string)[]): void {
    this.children.push(...children);
  }

  replaceChildren(...children: Element[]): void {
    this.children.length = 0;
    this.append(...children);
  }

  addEventListener(event: string, handler: () => void): void {
    this.events.set(event, handler);
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  child(index: number): Element {
    const node = this.children[index];
    if (!(node instanceof Element)) throw new Error(`Missing child ${index}`);
    return node;
  }

  find(predicate: (element: Element) => boolean): Element {
    const match = this.descendants().find(predicate);
    if (match === undefined) throw new Error("Missing matching element");
    return match;
  }

  descendants(): Element[] {
    return this.children.flatMap((child) =>
      child instanceof Element ? [child, ...child.descendants()] : [],
    );
  }

  press(): void {
    this.events.get("click")?.();
  }

  querySelectorAll(selector: string): Element[] {
    if (selector !== "[data-operator]")
      throw new Error(`Unexpected selector ${selector}`);
    return this.descendants().filter((node) =>
      Object.hasOwn(node.dataset, "operator"),
    );
  }

  get text(): string {
    return (
      this.textContent +
      this.children
        .map((child) => (typeof child === "string" ? child : child.text))
        .join("")
    );
  }
}

async function openFrame(frame: {
  locale: string;
  plugin?: { request: unknown };
}) {
  vi.resetModules();
  vi.stubGlobal("orca", frame);
  await import("../../src/host/plugin-ui/binding/start.ts");
}

beforeEach(async () => {
  await openFrame({ locale: "en" });
  vi.stubGlobal("document", {
    createElement: (tag: string) => new Element(tag),
    createElementNS: (_namespace: string, tag: string) => new Element(tag),
  });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

function operatorButton(): HTMLButtonElement {
  return new Element("button") as unknown as HTMLButtonElement;
}

describe("editor navigation", () => {
  it.each([
    ["en", "2 waiting for you", "Agents wait for your answer. Opens Runs."],
    [
      "de",
      "2 warten auf dich",
      "Agenten warten auf deine Antwort. Öffnet Läufe.",
    ],
  ])(
    "opens Runs from the waiting notice in %s",
    async (locale, label, title) => {
      await openFrame({ locale });
      const { createEditorHead } = await import(
        "../../src/host/plugin-ui/editor-head.ts"
      );
      const pick = vi.fn();
      const head = createEditorHead("Project", "list", pick, operatorButton());
      const notice = (head.view as unknown as Element).child(4).child(0);
      expect(notice.tag).toBe("button");
      expect(notice.hidden).toBe(true);

      head.updateWaitingCount(2);
      expect(notice.hidden).toBe(false);
      expect(notice.child(0).tag).toBe("svg");
      expect(notice.text).toBe(label);
      expect(notice.title).toBe(title);
      expect(notice.attributes.get("aria-label")).toBe(label);
      notice.events.get("click")?.();
      expect(pick).toHaveBeenLastCalledWith("runs");

      head.turn("runs");
      expect(notice.hidden).toBe(false);
      head.turn("settings");
      expect(notice.hidden).toBe(false);
      head.updateWaitingCount(0);
      expect(notice.hidden).toBe(true);
    },
  );

  it("shows two page tabs, the run count and a pressed Settings button", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const pick = vi.fn();
    const head = createEditorHead("Project", "map", pick, operatorButton());
    const header = head.view as unknown as Element;
    expect(header.tag).toBe("header");
    expect(header.child(0).className).toBe("t-breadcrumbs");
    const views = header.child(1);
    const tabs = header.child(3);
    const gear = header.child(4).child(2);
    expect(tabs.child(0).text).toBe("Work");
    expect(tabs.child(0).attributes.get("aria-selected")).toBe("true");
    head.updateRunCount(3);
    expect(tabs.child(1).text).toBe("Runs 3");
    tabs.child(1).events.get("click")?.();
    expect(pick).toHaveBeenLastCalledWith("runs");
    head.turn("runs");
    expect(tabs.child(1).attributes.get("aria-selected")).toBe("true");
    expect(views.hidden).toBe(true);
    gear.events.get("click")?.();
    expect(pick).toHaveBeenLastCalledWith("settings");
    head.turn("pipelines");
    expect(gear.attributes.get("aria-pressed")).toBe("true");
    expect(tabs.child(1).attributes.get("aria-selected")).toBe("false");
    expect(tabs.child(0).attributes.get("aria-selected")).toBe("false");
    expect(editorStyle).toContain("@media (width < 640px)");
  });

  it("keeps Work, Runs and Settings operable while Work has a whole-page state", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const pick = vi.fn();
    const head = createEditorHead("Project", "list", pick, operatorButton());
    const header = head.view as unknown as Element;
    const views = header.child(1);
    const tabs = header.child(3);
    const gear = header.child(4).child(2);

    head.showWorkViews(false);
    expect(views.hidden).toBe(true);
    tabs.child(1).events.get("click")?.();
    expect(pick).toHaveBeenLastCalledWith("runs");
    head.turn("runs");
    gear.events.get("click")?.();
    expect(pick).toHaveBeenLastCalledWith("settings");
    head.turn("settings");
    tabs.child(0).events.get("click")?.();
    expect(pick).toHaveBeenLastCalledWith("list");
    head.turn("list");
    expect(views.hidden).toBe(true);
    head.showWorkViews(true);
    expect(views.hidden).toBe(false);
  });

  it.each([
    [
      "en",
      "Start the operator: ask how runs and stages work or where the project stands, or have it make a change",
      "Operator started.",
    ],
    [
      "de",
      "Operator starten: frag, wie Läufe und Stufen arbeiten oder wo das Projekt steht, oder lass ihn etwas ändern",
      "Operator gestartet.",
    ],
  ])(
    "starts the operator without a task from the logo button in the head in %s",
    async (locale, label, started) => {
      const request = vi.fn(async () => ({ kind: "launched", terminal: "t" }));
      await openFrame({ locale, plugin: { request } });
      vi.stubGlobal("EDITOR_AXOLOTL_URL", "data:image/png;base64,logo");
      const [{ createEditorHead }, { operatorActions }, { texts }] =
        await Promise.all([
          import("../../src/host/plugin-ui/editor-head.ts"),
          import("../../src/host/plugin-ui/settings/operator.ts"),
          import("../../src/host/plugin-ui/frame.ts"),
        ]);
      const root = { querySelectorAll: () => [] } as unknown as HTMLElement;
      const operator = operatorActions(root, { project: "/project" });
      const head = createEditorHead(
        "Project",
        "runs",
        vi.fn(),
        operator.logoAction(texts.shell.operator),
      );
      const button = (head.view as unknown as Element).child(4).child(1);
      expect(button.child(0).tag).toBe("img");
      expect(button.child(0).src).toBe("data:image/png;base64,logo");
      expect(button.attributes.get("aria-label")).toBe(label);
      expect(button.title).toBe(label);

      button.events.get("click")?.();
      await vi.waitFor(() =>
        expect((operator.feedback as unknown as Element).text).toBe(started),
      );
      expect(request).toHaveBeenCalledWith(
        "operator.launch",
        { project: "/project", target: "operator" },
        { timeoutMs: 120_000 },
      );
    },
  );

  it.each([
    ["map", 1280, { page: "work", view: "map" }],
    ["map", 320, { page: "work", view: "list" }],
    ["list", 320, { page: "work", view: "list" }],
    ["settings", 320, { page: "settings", section: null }],
    ["pipelines", 320, { page: "settings", section: "pipelines" }],
  ] as const)(
    "opens a stored %s at %i px at its destination",
    async (page, width, destination) => {
      const { editorLocation, initialEditorPage } = await import(
        "../../src/host/plugin-ui/editor-navigation.ts"
      );
      const state = parseEditorState({ ...FIRST_EDITOR_STATE, page });
      expect(editorLocation(initialEditorPage(state.page, width))).toEqual(
        destination,
      );
    },
  );

  it("keeps the first and last two levels visible with the full map path on hover", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const head = createEditorHead("Project", "map", vi.fn(), operatorButton());
    const location = (head.view as unknown as Element).child(0);
    const path = location.child(1);
    const go = vi.fn();
    const back = vi.fn();
    head.updateMapPath(
      [
        { label: "Project", open: go },
        { label: "Release" },
        { label: "Area" },
        { label: "Epic", open: go },
        { label: "Feature", open: go },
      ],
      back,
    );
    expect(path.text).toBe("Project›…›Epic›Feature");
    expect(path.title).toBe("Project › Release › Area › Epic › Feature");
    expect(path.child(6).attributes.get("aria-current")).toBe("page");
    path.child(0).events.get("click")?.();
    expect(go).toHaveBeenCalledOnce();
    expect(location.child(0).disabled).toBe(false);
    location.child(0).events.get("click")?.();
    expect(back).toHaveBeenCalledOnce();
    head.turn("list");
    expect(path.text).toBe("Project");
    expect(location.child(0).disabled).toBe(true);
    head.turn("map");
    expect(path.text).toBe("Project›…›Epic›Feature");
  });
});

const configuredSettings: ProjectSettingsView = {
  initialized: true,
  backend: "local",
  size: "m",
  risk: "medium",
  stages: [
    {
      number: 1,
      reached: true,
      effectiveSkill: { name: "oxo-stage", source: "bundled", stage: 1 },
    },
    {
      number: 4,
      reached: false,
      effectiveSkill: { name: "design", source: "map" },
    },
  ],
  gates: [
    {
      kind: "verify",
      label: "verify",
      command: "npm run verify",
      source: ".oxolotl/oxolotl.json",
    },
    {
      kind: "merge",
      pipeline: "default",
      mode: "human",
      source: ".oxolotl/pipelines/default.json",
    },
  ],
  skills: { "stage-4": "design" },
};

describe("Settings accordion", () => {
  it("shows effective summaries in order and opens at most one section", async () => {
    const request = vi.fn(async (method: string) => {
      if (method === "project.settings")
        return { kind: "settings", settings: configuredSettings };
      if (method === "operator.launch")
        return { kind: "launched", terminal: "stage" };
      throw new Error(`Unexpected request ${method}`);
    });
    await openFrame({ locale: "en", plugin: { request } });
    const { mountSettings } = await import(
      "../../src/host/plugin-ui/settings/page.ts"
    );
    const root = new Element("div");
    const selected = vi.fn();
    const settings = mountSettings(
      root as unknown as HTMLElement,
      { project: "/project" },
      null,
      selected,
    );

    await settings.reload();
    const headers = root
      .descendants()
      .filter((node) => node.className === "settings-header");
    expect(
      headers.map((node) => [node.child(1).text, node.child(2).text]),
    ).toEqual([
      ["Project", "Local · m · Medium"],
      ["Stages", "1 of 2 reached"],
      ["Gates", "1 verify command · Merge approval: Manual"],
      ["Skills", "1 assignment"],
      ["Pipelines", "1 pipeline"],
    ]);
    const expanded = () =>
      headers.filter((node) => node.attributes.get("aria-expanded") === "true");
    expect(expanded()).toEqual([]);
    const stages = root.find((node) => node.className === "settings-stages");
    root
      .find(
        (node) =>
          node.attributes.get("aria-controls") === "settings-panel-stages",
      )
      .press();
    expect(expanded()).toHaveLength(1);
    expect(stages.text).toContain("Reached · oxo-stage 1");
    expect(stages.text).toContain("Open · design");
    const start = stages.descendants().filter((node) => node.tag === "button");
    expect(start.map((node) => node.text)).toEqual(["Start stage"]);
    start[0]?.press();
    expect(request).toHaveBeenLastCalledWith(
      "operator.launch",
      { project: "/project", target: 4 },
      { timeoutMs: 120_000 },
    );

    const gates = root.find(
      (node) => node.attributes.get("aria-controls") === "settings-panel-gates",
    );
    gates.press();
    expect(expanded()).toEqual([gates]);
    expect(root.text).toContain("npm run verify");
    expect(root.text).toContain(".oxolotl/pipelines/default.json");
    gates.press();
    expect(expanded()).toEqual([]);
    expect(selected).toHaveBeenLastCalledWith(null);
  });

  it("keeps an in-progress pipeline edit through collapse and a settings read error", async () => {
    let bad = false;
    let badPipelines = false;
    const project = { project: "/project" };
    const request = vi.fn(async (method: string) => {
      if (method === "project.settings")
        return bad
          ? { kind: "error", cause: "oxolotl.json: invalid JSON" }
          : { kind: "settings", settings: configuredSettings };
      if (method === "pipelines.setups" && badPipelines)
        return { kind: "error", cause: "Cannot read pipeline setups" };
      if (method === "pipelines.setups")
        return {
          kind: "pipelines",
          defaultAgent: "codex",
          agents: { kind: "agents", agents: [] },
          pipelines: [
            {
              kind: "usable",
              name: "default",
              pipelineFile: ".oxolotl/pipelines/default.json",
              coordinator: { agent: null, model: null, effort: null },
              steps: [],
            },
          ],
        };
      throw new Error(`Unexpected request ${method}`);
    });
    await openFrame({ locale: "en", plugin: { request } });
    vi.stubGlobal("EDITOR_AXOLOTL_URL", "data:image/png;base64,logo");
    vi.stubGlobal(
      "Option",
      class extends Element {
        constructor(label: string, value: string) {
          super("option");
          this.textContent = label;
          this.value = value;
        }
      },
    );
    const { mountSettings } = await import(
      "../../src/host/plugin-ui/settings/page.ts"
    );
    const root = new Element("div");
    const settings = mountSettings(
      root as unknown as HTMLElement,
      project,
      "pipelines",
      vi.fn(),
    );
    const model = () => root.find((node) => node.tag === "input");

    expect(root.text).toContain("Reading project settings");
    await settings.reload();
    const pipeline = root.find(
      (node) =>
        node.attributes.get("aria-controls") === "settings-panel-pipelines",
    );
    expect(pipeline.attributes.get("aria-expanded")).toBe("true");
    model().value = "pending-model";
    model().events.get("input")?.();
    pipeline.press();
    expect(pipeline.attributes.get("aria-expanded")).toBe("false");
    pipeline.press();
    expect(model().value).toBe("pending-model");

    bad = true;
    await settings.reload();
    expect(
      root.find(
        (node) => node.attributes.get("role") === "alert" && !node.hidden,
      ).text,
    ).toContain("oxolotl.json: invalid JSON");
    bad = false;
    root
      .find((node) => node.tag === "button" && node.text === "Read again")
      .press();
    await vi.waitFor(() => {
      expect(
        root.find((node) => node.className === "settings-article").hidden,
      ).toBe(false);
      expect(model().value).toBe("pending-model");
    });
    badPipelines = true;
    await settings.reload();
    await vi.waitFor(() =>
      expect(root.text).toContain("Cannot read pipeline setups"),
    );
    badPipelines = false;
    root
      .find((node) => node.tag === "button" && node.text === "Read again")
      .press();
    await vi.waitFor(() => expect(model().value).toBe("pending-model"));
    root
      .find((node) => node.tag === "button" && node.text === "Discard changes")
      .press();
    expect(model().value).toBe("");
  });

  // Story portable-views/130-native-forms: why nothing is there, what will appear, the action.
  it("explains a project without a pipeline and offers to create one", async () => {
    const request = vi.fn(async (method: string) => {
      if (method === "project.settings")
        return {
          kind: "settings",
          settings: { ...configuredSettings, gates: [] },
        };
      if (method === "pipelines.setups")
        return {
          kind: "pipelines",
          pipelines: [],
          agents: { kind: "agents", agents: [] },
          defaultAgent: "codex",
        };
      throw new Error(`Unexpected request ${method}`);
    });
    await openFrame({ locale: "en", plugin: { request } });
    const { mountSettings } = await import(
      "../../src/host/plugin-ui/settings/page.ts"
    );
    const { mountPipelines } = await import(
      "../../src/host/plugin-ui/pipelines/page.ts"
    );
    const settings = new Element("div");
    await mountSettings(
      settings as unknown as HTMLElement,
      { project: "/project" },
      "pipelines",
      vi.fn(),
    ).reload();
    const page = new Element("div");
    mountPipelines(page as unknown as HTMLElement, {
      project: "/project",
    }).reload();

    const why =
      "A pipeline names the steps a run takes and who works each. The operator creates one; it shows here.";
    for (const root of [settings, page])
      await vi.waitFor(() => {
        expect(root.text).toContain(`No pipelines configured.${why}`);
        expect(root.text).toContain("Create pipeline");
      });
  });

  it("shows the setup action and defaults for an uninitialized project", async () => {
    const request = vi.fn(async (method: string) => {
      if (method === "project.settings")
        return {
          kind: "settings",
          settings: {
            ...configuredSettings,
            initialized: false,
            size: null,
            risk: null,
          },
        };
      if (method === "operator.launch")
        return { kind: "launched", terminal: "setup" };
      throw new Error(`Unexpected request ${method}`);
    });
    await openFrame({ locale: "de", plugin: { request } });
    vi.stubGlobal("EDITOR_AXOLOTL_URL", "data:image/png;base64,logo");
    const { mountSettings } = await import(
      "../../src/host/plugin-ui/settings/page.ts"
    );
    const root = new Element("div");
    await mountSettings(
      root as unknown as HTMLElement,
      { project: "/project" },
      null,
      vi.fn(),
    ).reload();

    const notice = root.find((node) => node.className === "settings-notice");
    expect(notice.text).toContain(
      "BackendLokalGrößeUnbestimmtRisikoUnbestimmt",
    );
    notice
      .find(
        (node) =>
          node.tag === "button" && node.text === "Mit Operator einrichten",
      )
      .press();
    expect(request).toHaveBeenLastCalledWith(
      "operator.launch",
      { project: "/project", target: "setup" },
      { timeoutMs: 120_000 },
    );
  });
});
