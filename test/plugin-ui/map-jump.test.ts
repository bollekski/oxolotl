// Story portable-views/080: the map's node panel and its peek offer "Show terminal" and "To
// terminal" only where the host reports the capability navigation (`host.capabilities`), against
// a stand-in DOM and the editor frame of a host that answers the request.
import { setImmediate } from "node:timers/promises";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HostCapabilities } from "../../src/host/ui-facade.contract/index.ts";
import type { ItemStatus } from "../../src/logic/work.contract/index.ts";

class FakeElement {
  className = "";
  title = "";
  type = "";
  hidden = false;
  tabIndex = -1;
  parentNode: FakeElement | null = null;
  readonly dataset: Record<string, string> = {};
  readonly style: Record<string, string> = {};
  readonly classList = { toggle: () => {} };
  scrollTop = 0;
  scrollHeight = 0;
  clientHeight = 0;
  readonly children: (FakeElement | string)[] = [];

  get textContent(): string {
    return this.children
      .map((child) => (typeof child === "string" ? child : child.textContent))
      .join("");
  }

  set textContent(text: string) {
    this.replaceChildren(text);
  }

  append(...children: (FakeElement | string)[]): void {
    for (const child of children)
      if (typeof child !== "string") child.parentNode = this;
    this.children.push(...children);
  }

  replaceChildren(...children: (FakeElement | string)[]): void {
    this.children.length = 0;
    this.append(...children);
  }

  remove(): void {
    this.parentNode = null;
  }

  setAttribute(): void {}
  click?: () => void;
  addEventListener(event: string, handler: () => void): void {
    if (event === "click") this.click = handler;
  }
  focus(): void {}

  *descendants(): Iterable<FakeElement> {
    for (const child of this.children) {
      if (typeof child === "string") continue;
      yield child;
      yield* child.descendants();
    }
  }
}

/** The texts of the visible buttons below `root`. */
function buttons(root: FakeElement): string[] {
  return Array.from(root.descendants())
    .filter((node) => node.type === "button" && !node.hidden)
    .map((node) => node.textContent);
}

/** Holds the host's reply until the view has opened. */
async function editor() {
  const { promise, resolve } = Promise.withResolvers<HostCapabilities>();
  vi.stubGlobal("orca", {
    locale: "en",
    plugin: {
      request: async (name: string) => {
        if (name !== "host.capabilities")
          throw new Error(`the scenario sends no ${name}`);
        return promise;
      },
    },
  });
  vi.resetModules();
  await import("../../src/host/plugin-ui/binding/start.ts");
  return {
    node: await import("../../src/host/plugin-ui/map/node.ts"),
    peek: await import("../../src/host/plugin-ui/map/peek.ts"),
    reportCapabilities: resolve,
  };
}

const star = {
  id: "010-ready",
  title: "Ready story",
  type: "story",
  state: "free",
  guest: false,
  bug: false,
  review: false,
  delivery: null,
  rank: 0,
  ring: null,
  outer: null,
  progress: null,
} as const;

const item = {
  id: "010-ready",
  type: "story",
  title: "Ready story",
  delivery: "built",
  delivered: true,
  disposition: null,
} as unknown as ItemStatus;

const badge = {
  agent: "claude",
  terminal: "term_1",
  state: "working",
  step: "build",
} as const;

beforeEach(() => {
  vi.stubGlobal("document", {
    createElement: () => new FakeElement(),
    createElementNS: () => new FakeElement(),
    addEventListener: () => {},
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  ["raw", null, "raw"],
  ["cut", "needs-info", "needs-info"],
] as const)(
  "opens a talk from a %s feature with disposition %s",
  async (maturity, disposition, reason) => {
    const { node } = await editor();
    const frame = new FakeElement();
    const start = vi.fn();
    const panel = node.createNodePanel({
      project: { project: "/project" },
      frame: frame as unknown as HTMLElement,
      close: () => {},
      peek: () => {},
      start,
    });
    const feature = { ...star, type: "feature", title: "Search" } as const;
    panel.show({
      field: {
        level: null,
        kind: "project",
        title: "Project",
        stars: [feature],
        edges: [],
        done: 0,
        total: 1,
        next: 0,
        reached: false,
      },
      star: feature,
      item: {
        ...item,
        type: "feature",
        title: "Search",
        delivery: null,
        delivered: null,
        maturity,
        disposition,
      },
      badge: null,
    });
    const button = Array.from(frame.descendants()).find(
      (n) => n.textContent === "Start",
    );
    button?.click?.();
    expect(start).toHaveBeenCalledWith(
      { id: "010-ready", title: "Search", built: false, talk: reason },
      button,
    );
  },
);

describe("the map's jumps to an agent's terminal", () => {
  it.each([
    [{ navigation: true, status: true }, ["Peek", "Show terminal"]],
    [{ navigation: false, status: false }, ["Peek"]],
  ])(
    "on a host with %j the node panel of a star with an agent at work offers %j",
    async (capabilities, offered) => {
      const { node, reportCapabilities } = await editor();
      const frame = new FakeElement();
      const panel = node.createNodePanel({
        project: { project: "/project" },
        frame: frame as unknown as HTMLElement,
        close: () => {},
        peek: () => {},
        start: () => {},
      });

      panel.show({
        field: {
          level: null,
          kind: "project",
          title: "Project",
          stars: [star],
          edges: [],
          done: 0,
          total: 1,
          next: 1,
          reached: false,
        },
        star,
        item,
        badge,
      });

      const actions = Array.from(frame.descendants()).filter(
        (node) => node.className === "k-node-actions",
      )[0];
      expect(buttons(actions as FakeElement)).toEqual(["Peek"]);
      reportCapabilities(capabilities);
      await setImmediate();
      expect(buttons(actions as FakeElement)).toEqual(offered);
    },
  );

  it.each([
    [{ navigation: true, status: true }, ["To terminal", "Close"]],
    [{ navigation: false, status: false }, ["Close"]],
  ])(
    "on a host with %j the live view's peek offers %j",
    async (capabilities, offered) => {
      const { peek, reportCapabilities } = await editor();
      const frame = new FakeElement();
      vi.stubGlobal("window", { setTimeout: () => 0, clearTimeout: () => {} });

      peek
        .createPeek({ frame: frame as unknown as HTMLElement })
        .open(
          { terminal: "term_1", name: "Ready story", agent: "claude" },
          () => {},
        );

      expect(buttons(frame)).toEqual(["Close"]);
      reportCapabilities(capabilities);
      await setImmediate();
      expect(buttons(frame)).toEqual(offered);
    },
  );
});
