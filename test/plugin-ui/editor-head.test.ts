import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browser, orca } from "../../src/host/plugin-ui/binding/identity.ts";
import { editorStyle } from "../../src/host/plugin-ui/style.ts";
import {
  FIRST_EDITOR_STATE,
  type ProjectSettingsView,
  parseEditorState,
} from "../../src/host/ui-facade.contract/index.ts";
import { Element } from "./fake-element.ts";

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

const projectRequest = { project: "/project" };

function key(node: Element, key: string, target: Element = node) {
  const handler = node.events.get("keydown") as (event: unknown) => void;
  handler({ key, target, preventDefault: vi.fn(), stopPropagation: vi.fn() });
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
      const head = createEditorHead("Project", "list", pick, projectRequest);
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
    const head = createEditorHead("Project", "map", pick, projectRequest);
    const header = head.view as unknown as Element;
    expect(header.tag).toBe("header");
    expect(header.child(0).className).toBe("t-breadcrumbs");
    const views = header.child(1);
    const tabs = header.child(3);
    const gear = header.child(4).child(2);
    expect(views.child(2).attributes.get("aria-label")).toBe("Board");
    views.child(2).press();
    expect(pick).toHaveBeenLastCalledWith("board");
    head.turn("board");
    expect(views.child(2).attributes.get("aria-selected")).toBe("true");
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
    const head = createEditorHead("Project", "list", pick, projectRequest);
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
    ["en", "Agents", "Operator started.", "Watches a running session"],
    ["de", "Agenten", "Operator gestartet.", "Begleitet eine laufende Session"],
  ])(
    "navigates the menu and starts the operator without a task in %s",
    async (locale, label, started, hint) => {
      const request = vi.fn(async (method: string) =>
        method === "project.evolution"
          ? {
              kind: "evolution",
              trigger: { kind: "on-demand" },
              waiting: null,
              autonomy: 2,
            }
          : { kind: "launched", terminal: "t" },
      );
      await openFrame({ locale, plugin: { request } });
      const { createEditorHead } = await import(
        "../../src/host/plugin-ui/editor-head.ts"
      );
      const pick = vi.fn();
      const head = createEditorHead("Project", "runs", pick, projectRequest);
      const header = head.view as unknown as Element;
      const picker = header.child(4).child(1);
      const trigger = picker.child(0);
      const menu = picker.child(1);
      expect(trigger.text).toBe(label);
      expect(menu.hidden).toBe(true);
      key(trigger, "ArrowDown");
      expect(menu.hidden).toBe(false);
      expect(menu.child(0).focus).toHaveBeenCalledOnce();
      expect(menu.child(1).text).toContain(hint);
      key(menu, "ArrowUp", menu.child(0));
      expect(menu.child(2).focus).toHaveBeenCalledOnce();
      key(menu, "Escape", menu.child(2));
      expect(menu.hidden).toBe(true);
      expect(trigger.focus).toHaveBeenCalledOnce();
      trigger.press();
      menu.child(1).press();
      expect(pick).toHaveBeenCalledWith("companion");
      trigger.focus.mockClear();
      head.turn("companion");
      expect(trigger.focus).toHaveBeenCalledOnce();
      expect(trigger.attributes.get("aria-pressed")).toBe("true");
      expect(header.child(0).child(1).text).toBe("Project›Companion");
      expect(menu.hidden).toBe(true);
      head.turn("runs");
      expect(trigger.attributes.get("aria-pressed")).toBe("false");
      trigger.press();
      menu.child(0).press();
      await vi.waitFor(() =>
        expect((head.feedback as unknown as Element).text).toBe(started),
      );
      expect(request).toHaveBeenCalledWith(
        "operator.launch",
        { project: "/project", target: "operator" },
        { timeoutMs: 120_000 },
      );
    },
  );

  it.each([
    [
      { kind: "evolution", trigger: { kind: "off" }, waiting: null },
      "Evolution is off. Set up with operator.",
      true,
    ],
    [
      {
        kind: "evolution",
        trigger: { kind: "after-run" },
        waiting: "steps/build.md",
      },
      "steps/build.md awaits your answer. Reply in the coach’s terminal.",
      false,
    ],
    [
      { kind: "error", cause: "invalid autonomy" },
      "invalid autonomy Check the project settings",
      false,
    ],
  ] as const)(
    "offers setup only when off and prevents a coach start for %j",
    async (state, hint, setup) => {
      const request = vi.fn(async (method: string) =>
        method === "project.evolution"
          ? state
          : { kind: "launched", terminal: "t" },
      );
      await openFrame({ locale: "en", plugin: { request } });
      const { createEditorHead } = await import(
        "../../src/host/plugin-ui/editor-head.ts"
      );
      const head = createEditorHead("Project", "map", vi.fn(), projectRequest);
      const picker = (head.view as unknown as Element).child(4).child(1);
      picker.child(0).press();
      const coach = picker.child(1).child(2);
      await vi.waitFor(() => expect(coach.text).toContain(hint));
      coach.press();
      if (setup)
        expect(request).toHaveBeenLastCalledWith(
          "operator.launch",
          { project: "/project", target: "setup" },
          { timeoutMs: 120_000 },
        );
      else expect(request).toHaveBeenCalledTimes(1);
    },
  );

  it("offers the setup again only after a pending operator start has ended", async () => {
    const launch = Promise.withResolvers<unknown>();
    const request = vi.fn(async (method: string) =>
      method === "project.evolution"
        ? { kind: "evolution", trigger: { kind: "off" }, waiting: null }
        : launch.promise,
    );
    await openFrame({ locale: "en", plugin: { request } });
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const head = createEditorHead("Project", "map", vi.fn(), projectRequest);
    const picker = (head.view as unknown as Element).child(4).child(1);
    const operator = picker.child(1).child(0);
    const coach = picker.child(1).child(2);
    picker.child(0).press();
    operator.press();
    picker.child(0).press();
    await vi.waitFor(() => expect(coach.text).toContain("Evolution is off."));
    coach.press();
    expect(coach.getAttribute("aria-disabled")).toBe("true");
    expect(operator.getAttribute("aria-disabled")).toBe("true");
    launch.resolve({ kind: "launched", terminal: "t" });
    await vi.waitFor(() =>
      expect(coach.getAttribute("aria-disabled")).toBe("false"),
    );
    expect(operator.getAttribute("aria-disabled")).toBe("false");
  });

  it.each([
    [{ kind: "launched", terminal: "t" }, "Coach started."],
    [
      { kind: "error", cause: "runner refused" },
      "Coach could not start. runner refused Check the project settings",
    ],
  ])("keeps a single launch visible until %j", async (answer, result) => {
    const launch = Promise.withResolvers<unknown>();
    const request = vi.fn(async (method: string) =>
      method === "project.evolution"
        ? { kind: "evolution", trigger: { kind: "on-demand" }, waiting: null }
        : launch.promise,
    );
    await openFrame({ locale: "en", plugin: { request } });
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const head = createEditorHead(
      "Project",
      "settings",
      vi.fn(),
      projectRequest,
    );
    const picker = (head.view as unknown as Element).child(4).child(1);
    const feedback = head.feedback as unknown as Element;
    picker.child(0).press();
    const coach = picker.child(1).child(2);
    await vi.waitFor(() =>
      expect(coach.getAttribute("aria-disabled")).toBe("false"),
    );
    coach.press();
    expect(feedback.text).toBe("Starting coach …");
    picker.child(0).press();
    coach.press();
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenLastCalledWith("coach.launch", projectRequest, {
      timeoutMs: 120_000,
    });
    launch.resolve(answer);
    await vi.waitFor(() => expect(feedback.text).toContain(result));
  });

  it.each([
    ["map", 1280, { page: "work", view: "map" }],
    ["map", 320, { page: "work", view: "list" }],
    ["board", 320, { page: "work", view: "board" }],
    ["list", 320, { page: "work", view: "list" }],
    ["settings", 320, { page: "settings", section: null }],
    ["pipelines", 320, { page: "settings", section: "pipelines" }],
    ["companion", 320, { page: "companion" }],
  ] as const)(
    "opens a stored %s at %i px at its destination",
    async (page, width, destination) => {
      const { editorLocation, initialEditorPage } = await import(
        "../../src/host/plugin-ui/editor-navigation.ts"
      );
      const state = parseEditorState({ ...FIRST_EDITOR_STATE, page });
      expect(
        editorLocation(initialEditorPage(state.page, width, orca)),
      ).toEqual(destination);
    },
  );

  it("offers no companion in a browser, whose stored companion page opens on the map", async () => {
    const [{ createEditorHead }, { initialEditorPage }, frame] =
      await Promise.all([
        import("../../src/host/plugin-ui/editor-head.ts"),
        import("../../src/host/plugin-ui/editor-navigation.ts"),
        import("../../src/host/plugin-ui/frame.ts"),
      ]);
    frame.connect({ ...frame.transport, identity: browser });

    const head = createEditorHead("Project", "map", vi.fn(), projectRequest);

    expect((head.view as unknown as Element).text).not.toContain("Companion");
    expect(initialEditorPage("companion", 1280, browser)).toBe("map");
  });

  it("keeps the first and last two levels visible with the full map path on hover", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const head = createEditorHead("Project", "map", vi.fn(), projectRequest);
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
  worktree: true,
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
      if (method === "project.evolution")
        return {
          kind: "evolution",
          trigger: { kind: "threshold", items: 5 },
          autonomy: 3,
          waiting: null,
        };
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
      ["Runs", "Worktree"],
      ["Project", "Local · m · Medium"],
      ["Stages", "1 of 2 done"],
      ["Gates", "1 verify command · Merge approval: Manual"],
      ["Skills", "1 assignment"],
      ["Pipelines", "1 pipeline"],
      ["Evolution", "After 5 items · Autonomy level 3"],
      ["Agents", "All projects"],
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
    expect(stages.text).toContain("Done · oxo-stage 1");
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

  it("saves the worktree choice and takes it back when saving fails", async () => {
    let saved = true;
    let refuse = false;
    const request = vi.fn(
      async (method: string, input?: { worktree: boolean }) => {
        if (method === "runs.saveWorktree") {
          if (refuse || input === undefined)
            throw new Error("Cannot save runs.json. Check write access.");
          saved = input.worktree;
          return { kind: "saved" };
        }
        if (method === "project.settings")
          return {
            kind: "settings",
            settings: { ...configuredSettings, worktree: saved },
          };
        return { kind: "error", cause: "not asked here" };
      },
    );
    await openFrame({ locale: "en", plugin: { request } });
    const { mountSettings } = await import(
      "../../src/host/plugin-ui/settings/page.ts"
    );
    const root = new Element("div");
    const settings = mountSettings(
      root as unknown as HTMLElement,
      { project: "/project" },
      "runs",
      vi.fn(),
    );
    await settings.reload();
    const box = root
      .find((node) => node.className === "settings-worktree")
      .find((node) => node.tag === "input") as Element & { checked: boolean };
    const toggle = async (on: boolean) => {
      box.checked = on;
      await box.events.get("change")?.();
    };
    expect(box.checked).toBe(true);

    await toggle(false);
    expect(saved).toBe(false);
    expect(root.text).toContain("RunsWithout worktree");

    refuse = true;
    await toggle(true);
    expect(box.checked).toBe(false);
    expect(root.text).toContain("Cannot save runs.json. Check write access.");
  });

  it("keeps an in-progress pipeline edit through collapse and a settings read error", async () => {
    let bad = false;
    let badPipelines = false;
    const project = { project: "/project" };
    const request = vi.fn(async (method: string) => {
      if (method === "project.evolution")
        return {
          kind: "evolution",
          trigger: { kind: "threshold", items: 5 },
          autonomy: 3,
          waiting: null,
        };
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
    const model = () =>
      root
        .find((node) => node.className === "settings-pipeline" && !node.hidden)
        .find((node) => node.tag === "input");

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
      if (method === "project.evolution")
        return {
          kind: "evolution",
          trigger: { kind: "threshold", items: 5 },
          autonomy: 3,
          waiting: null,
        };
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
      if (method === "project.evolution")
        return {
          kind: "evolution",
          trigger: { kind: "threshold", items: 5 },
          autonomy: 3,
          waiting: null,
        };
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

it.each([
  ["en", "Watched session’s agent", "Settings › Plugins › oxolotl"],
  ["de", "Agent der beobachteten Sitzung", "Einstellungen › Plugins › oxolotl"],
])("edits only unlocked agent fields in %s", async (locale, watched, place) => {
  const request = vi.fn(async (method: string) => {
    if (method === "agents.save") throw new Error("permission denied");
    return {
      agents: ["codex"],
      settingsFile: null,
      values: {
        operatorAgent: "",
        operatorModel: "",
        operatorEffort: "",
        companionAgent: "",
        companionModel: "",
        companionEffort: "",
        coachAgent: "",
        coachModel: "",
        coachEffort: "",
      },
    };
  });
  await openFrame({ locale, plugin: { request } });
  const { agentPanel } = await import(
    "../../src/host/plugin-ui/settings/agents.ts"
  );
  const panel = new Element("div");
  const agents = agentPanel(panel as unknown as HTMLElement, projectRequest);
  await agents.reload();
  expect(panel.text).toContain(place);
  const rows = panel.descendants().filter((node) => node.tag === "fieldset");
  expect(rows.map((row) => row.child(0).text)).toEqual([
    "Operator",
    "Companion",
    "Coach",
  ]);
  const companion = panel.find(
    (node) => node.tag === "fieldset" && node.text.includes(watched),
  );
  const agent = companion.find((node) => node.tag === "select");
  const fields = companion.descendants().filter((node) => node.tag === "input");
  expect(fields.map((field) => field.disabled)).toEqual([true, true]);
  agent.value = "codex";
  agent.events.get("change")?.();
  expect(fields.map((field) => field.disabled)).toEqual([false, false]);
  const model = companion.find((node) => node.tag === "input");
  model.value = "fast";
  model.events.get("input")?.();
  const save = panel.find((node) => node.tag === "button");
  vi.stubGlobal("document", { ...document, activeElement: save });
  save.press();
  await vi.waitFor(() => expect(panel.text).toContain("permission denied"));
  await vi.waitFor(() => expect(save.focus).toHaveBeenCalledOnce());
  expect(request).toHaveBeenLastCalledWith("agents.save", {
    project: "/project",
    changes: { companionAgent: "codex", companionModel: "fast" },
  });
  expect(
    panel.find((node) => node.tag === "input" && node.value === "fast")
      .disabled,
  ).toBe(false);
  const typed = panel.find(
    (node) => node.tag === "input" && node.value === "fast",
  );
  await agents.reload();
  expect(panel.contains(typed)).toBe(true);
  expect(typed.value).toBe("fast");
});

it("reads the open section Agents again when the page is read again", async () => {
  let coachModel = "before";
  const request = vi.fn(async (method: string) => {
    if (method === "project.settings")
      return { kind: "settings", settings: configuredSettings };
    if (method === "agents.settings")
      return {
        agents: ["codex"],
        settingsFile: null,
        values: {
          operatorAgent: "",
          operatorModel: "",
          operatorEffort: "",
          companionAgent: "",
          companionModel: "",
          companionEffort: "",
          coachAgent: "",
          coachModel,
          coachEffort: "",
        },
      };
    throw new Error(`Unexpected request ${method}`);
  });
  await openFrame({ locale: "en", plugin: { request } });
  const { mountSettings } = await import(
    "../../src/host/plugin-ui/settings/page.ts"
  );
  const root = new Element("div");
  const settings = mountSettings(
    root as unknown as HTMLElement,
    projectRequest,
    "agents",
    vi.fn(),
  );
  const shows = (value: string) =>
    root
      .descendants()
      .some((node) => node.tag === "input" && node.value === value);
  await vi.waitFor(() => expect(shows("before")).toBe(true));
  coachModel = "after";
  await settings.reload();
  await vi.waitFor(() => expect(shows("after")).toBe(true));
});
