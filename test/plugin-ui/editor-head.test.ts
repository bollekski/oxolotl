import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorStyle } from "../../src/host/plugin-ui/style.ts";
import {
  FIRST_EDITOR_STATE,
  parseEditorState,
} from "../../src/host/plugin-worker.contract/index.ts";

class Element {
  className = "";
  title = "";
  textContent = "";
  disabled = false;
  hidden = false;
  src = "";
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

  get text(): string {
    return (
      this.textContent +
      this.children
        .map((child) => (typeof child === "string" ? child : child.text))
        .join("")
    );
  }
}

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("orca", { locale: "en" });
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
      vi.stubGlobal("orca", { locale });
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
      vi.stubGlobal("orca", { locale, plugin: { request } });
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
