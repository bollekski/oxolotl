// How often an editor asks the worker for its work store, and that it asks only while someone can
// see the answer: src/host/plugin-ui/editor-project.ts against the frames of the fake Orca host.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorTransport } from "../../src/host/plugin-ui/binding/frame.ts";
import { followWork } from "../../src/host/plugin-ui/editor-project.ts";
import {
  events,
  requests,
  WATCH_RENEWAL_MS,
} from "../../src/host/ui-facade.contract/index.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";

let host: FakeOrcaHost;
beforeEach(() => {
  vi.useFakeTimers();
  host = fakeOrcaHost();
  host.orca.panels.handle(requests.workWatch, async () => ({
    kind: "watching",
    project: "/first",
    watchId: "watch",
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const onScreen = () => Promise.resolve();
const outOfSight = () => new Promise<void>(() => {});

function openEditor(seen: () => Promise<void> = onScreen) {
  const frame = host.editorFrame();
  let refreshes = 0;
  const stop = followWork(
    editorTransport(frame),
    { project: "/first" },
    async () => {
      refreshes++;
    },
    seen,
  );
  return { frame, stop, refreshes: () => refreshes };
}

/** An agent keeps writing into the work store: one change each 150 ms. */
async function busyStore(ms: number): Promise<void> {
  for (let at = 0; at < ms; at += 150) {
    host.orca.panels.post(events.workChanged, { project: "/first" });
    await vi.advanceTimersByTimeAsync(150);
  }
}

describe("an editor following its work store", () => {
  it("stays within Orca's request budget while the store changes all the time", async () => {
    const editors = [openEditor(), openEditor(), openEditor()];

    await busyStore(30_000);

    expect(editors.flatMap((editor) => editor.frame.refused)).toEqual([]);
  });

  it("takes in the last change of a burst", async () => {
    const editor = openEditor();
    await busyStore(1_000);
    const during = editor.refreshes();

    await vi.advanceTimersByTimeAsync(5_000);

    expect(editor.refreshes()).toBe(during + 1);
  });

  it("shows its project at once and asks no more while it is out of sight", async () => {
    const editor = openEditor(outOfSight);

    await busyStore(10_000);

    expect(editor.refreshes()).toBe(1);
    expect(editor.frame.sent).toEqual([requests.workWatch]);
  });

  it("asks nothing once it is closed", async () => {
    const editor = openEditor();
    await vi.advanceTimersByTimeAsync(5_000);
    editor.stop();
    const before = editor.frame.sent.length;

    await busyStore(5_000);
    await vi.advanceTimersByTimeAsync(WATCH_RENEWAL_MS);

    expect(editor.frame.sent.length).toBe(before);
  });

  it("catches up at the next renewal after Orca refused one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const greedy = host.editorFrame();
    const spend = Array.from({ length: 120 }, () =>
      greedy.plugin.request(requests.workWatch, {}),
    );
    await Promise.all(spend);
    const editor = openEditor();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(editor.frame.refused).toEqual([requests.workWatch]);
    const before = editor.refreshes();

    await vi.advanceTimersByTimeAsync(WATCH_RENEWAL_MS);

    expect(editor.refreshes()).toBe(before + 1);
  });
});
