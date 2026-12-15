import { afterEach, expect, it, vi } from "vitest";
import { DEFAULT_MAP_SETTINGS } from "../../src/host/ui-facade.contract/index.ts";

class Element {
  constructor(tag: string) {
    this.tag = tag;
  }

  readonly tag: string;
  value = "";
  textContent = "";
  disabled = false;
  readonly children: (Element | string)[] = [];
  readonly events = new Map<string, () => void>();
  readonly classList = { toggle: vi.fn() };

  append(...children: (Element | string)[]) {
    this.children.push(...children);
  }
  prepend(child: Element) {
    this.children.unshift(child);
  }
  addEventListener(event: string, handler: () => void) {
    this.events.set(event, handler);
  }
  setAttribute() {}
}

afterEach(() => vi.unstubAllGlobals());

it("offers the tracker refresh actions, saves the selected interval and reloads immediately", async () => {
  const request = vi.fn(async () => ({ kind: "saved" }));
  vi.stubGlobal("orca", { locale: "en", plugin: { request } });
  await import("../../src/host/plugin-ui/binding/start.ts");
  vi.stubGlobal("document", {
    createElement: (tag: string) => new Element(tag),
    createElementNS: (_namespace: string, tag: string) => new Element(tag),
  });
  const { createControls } = await import(
    "../../src/host/plugin-ui/map/controls.ts"
  );
  const create = (reload: (() => Promise<void>) | null) =>
    createControls({
      project: { project: "/fixture" },
      frame: document.createElement("div"),
      fieldBox: document.createElement("div"),
      settings: DEFAULT_MAP_SETTINGS,
      reload,
      relayout: () => {},
      redraw: () => {},
    }).buttons as unknown as Element[];

  const pending = Promise.withResolvers<void>();
  const reload = vi.fn(() => pending.promise);
  const [action, interval] = create(reload).slice(-2);
  if (action === undefined || interval === undefined)
    throw new Error("Missing refresh actions.");
  expect(action.children).toEqual(["Reload"]);
  expect(interval.tag).toBe("select");
  expect(interval.value).toBe("30");
  expect(interval.children).toMatchObject([
    { value: "0", textContent: "Off" },
    { value: "5", textContent: "5 s" },
    { value: "10", textContent: "10 s" },
    { value: "30", textContent: "30 s" },
    { value: "60", textContent: "60 s" },
  ]);
  interval.value = "0";
  interval.events.get("change")?.();
  expect(request).toHaveBeenCalledWith("map.saveSettings", {
    project: "/fixture",
    settings: { ...DEFAULT_MAP_SETTINGS, refreshSeconds: 0 },
  });

  action.events.get("click")?.();
  expect(reload).toHaveBeenCalledOnce();
  expect(action.disabled).toBe(true);
  pending.resolve();
  await vi.waitFor(() => expect(action.disabled).toBe(false));
  const local = create(null);
  expect(
    local.some(
      (control) =>
        control.tag === "select" || control.children.includes("Reload"),
    ),
  ).toBe(false);
});
