import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Typography = { fontSize: number; fontFamily?: string };

async function openEditor(read: () => Promise<Typography | null>) {
  const call = vi.fn(read);
  let change: (typography: Typography) => void = () => {
    throw new Error("Editor did not subscribe to typography changes");
  };
  vi.stubGlobal("orca", {
    locale: "en",
    host: { has: () => true, call },
    on(event: string, handler: typeof change) {
      expect(event).toBe("editor.typography.changed");
      change = handler;
    },
  });
  await import("../../src/host/plugin-ui/binding/start.ts");
  const { transport } = await import("../../src/host/plugin-ui/frame.ts");
  const style = { fontSize: "", fontFamily: "" };
  const opened = transport.followFontSize(style);
  return {
    style,
    opened,
    call,
    change: (typography: Typography) => change(typography),
  };
}

beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("takes the file editor's effective size on open and follows settings and zoom", async () => {
  const { style, opened, call, change } = await openEditor(async () => ({
    fontSize: 12,
    fontFamily: "monospace",
  }));
  await opened;
  expect(call).toHaveBeenCalledExactlyOnceWith("editor.readTypography");
  expect(style).toEqual({ fontSize: "12px", fontFamily: "" });

  change({ fontSize: 16 });
  expect(style.fontSize).toBe("16px");
  change({ fontSize: 17.5 });
  expect(style.fontSize).toBe("17.5px");
});

it("keeps a live change received while the initial size is in flight", async () => {
  const initial = Promise.withResolvers<Typography>();
  const { style, opened, change } = await openEditor(() => initial.promise);
  change({ fontSize: 16 });
  initial.resolve({ fontSize: 12 });
  await opened;
  expect(style.fontSize).toBe("16px");
});

it("uses 13 px and reports why when Orca returns no typography", async () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { style, opened, change } = await openEditor(async () => null);
  await opened;
  expect(style.fontSize).toBe("13px");
  expect(warning).toHaveBeenCalledWith(
    expect.stringContaining(
      "editor.readTypography returned no usable font size",
    ),
  );
  change({ fontSize: 16 });
  expect(style.fontSize).toBe("16px");
});

it("uses 13 px and names the reason when the host call fails", async () => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { style, opened } = await openEditor(async () => {
    throw new Error("host unavailable");
  });
  await opened;
  expect(style.fontSize).toBe("13px");
  expect(warning).toHaveBeenCalledWith(
    expect.stringContaining("editor.readTypography failed: host unavailable"),
  );
});
