import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorStyle } from "../../src/host/plugin-ui/style.ts";
import { editorPages } from "../../src/host/plugin-worker.contract/index.ts";

class Element {
  className = "";
  title = "";
  textContent = "";
  disabled = false;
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

  replaceChildren(): void {
    this.children.length = 0;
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
  vi.stubGlobal("orca", { locale: "en" });
  vi.stubGlobal("document", {
    createElement: (tag: string) => new Element(tag),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("editor navigation", () => {
  it("uses the same header and action slots on every page", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const pick = vi.fn();
    const head = createEditorHead("Project", "map", pick);
    const header = head.view as unknown as Element;
    expect(header.tag).toBe("header");
    expect(header.child(0).className).toBe("t-breadcrumbs");
    const actions = header.child(1);
    const tabs = [...actions.children];
    for (const [index, page] of editorPages.entries()) {
      head.turn(page);
      expect(header.child(1)).toBe(actions);
      expect(actions.children).toEqual(tabs);
      expect(actions.child(index).attributes.get("aria-selected")).toBe("true");
      expect(actions.child(index).focus).toHaveBeenCalledOnce();
      actions.child(index).events.get("click")?.();
      expect(pick).toHaveBeenLastCalledWith(page);
    }
    expect(editorStyle).toMatch(
      /\.t-head \{[^}]*grid-template-columns: minmax\(0, 1fr\) 26rem/,
    );
    expect(editorStyle).toMatch(
      /\.t-views \{[^}]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/,
    );
    expect(editorStyle).toMatch(
      /@media \(max-width: 749px\) \{\s*\.t-head \{ grid-template-columns: minmax\(0, 1fr\)/,
    );
  });

  it("keeps the first and last two levels visible with the full map path on hover", async () => {
    const { createEditorHead } = await import(
      "../../src/host/plugin-ui/editor-head.ts"
    );
    const head = createEditorHead("Project", "map", vi.fn());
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
