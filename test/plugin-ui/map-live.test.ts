// How often the map asks the worker. Orca admits 120 requests per 10 s from all editors of the
// plugin together: src/host/plugin-ui/map/live.ts against the frames of the fake Orca host.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import activate from "../../src/host/plugin-worker/main.ts";
import {
  type AgentState,
  events,
  requests,
  startRequests,
} from "../../src/host/ui-facade.contract/index.ts";
import { type FakeOrcaHost, fakeOrcaHost } from "../fake-orca-host/index.ts";

let host: FakeOrcaHost;
beforeEach(() => {
  vi.useFakeTimers();
  host = fakeOrcaHost();
  activate(host.orca);
  host.orca.panels.handle(requests.workLive, async () => ({}));
  host.orca.panels.handle(startRequests.sessionsList, async () => ({}));
  vi.stubGlobal("document", {
    hidden: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.stubGlobal("requestAnimationFrame", (frame: () => void) =>
    setTimeout(frame, 16),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** An editor of its own, as Orca loads each one with its own modules. */
async function openMap(project: string) {
  const frame = host.editorFrame();
  vi.stubGlobal("orca", frame);
  vi.resetModules();
  await import("../../src/host/plugin-ui/binding/start.ts");
  const { followLive } = await import("../../src/host/plugin-ui/map/live.ts");
  const live = followLive({ project }, () => {});
  return Object.assign(frame, { stop: live.stop });
}

/** Agents anywhere in Orca report their state, ten times a second. */
async function busyAgents(ms: number): Promise<void> {
  for (let at = 0; at < ms; at += 100) {
    await host.emit("agent.status.changed", { state: "working" });
    await vi.advanceTimersByTimeAsync(100);
  }
}

describe("the map of several open editors", () => {
  it("refreshes the waiting count on agent status changes in the open editor", async () => {
    let state: AgentState = "working";
    host.orca.panels.handle(requests.workLive, async () => ({
      kind: "live",
      workers: { kind: "workers", workers: [] },
      agents: { kind: "agents", agents: [{ terminal: "term_1", state }] },
    }));
    vi.stubGlobal("orca", host.editorFrame());
    vi.resetModules();
    await import("../../src/host/plugin-ui/binding/start.ts");
    const { followLive } = await import("../../src/host/plugin-ui/map/live.ts");
    const { waitingAgentCount } = await import(
      "../../src/host/plugin-ui/map/live-model.ts"
    );
    const show = vi.fn();
    const live = followLive({ project: "/first" }, () => {
      show(waitingAgentCount(live.current()));
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(show).toHaveBeenLastCalledWith(0);

    state = "blocked";
    await host.emit("agent.status.changed", { state });
    await vi.advanceTimersByTimeAsync(2_100);
    expect(show).toHaveBeenLastCalledWith(1);

    state = "done";
    await host.emit("agent.status.changed", { state });
    await vi.advanceTimersByTimeAsync(2_100);
    expect(show).toHaveBeenLastCalledWith(0);
    live.stop();
  });

  it("stays within Orca's request budget while agents work", async () => {
    const editors = [
      await openMap("/first"),
      await openMap("/second"),
      await openMap("/third"),
    ];

    await busyAgents(20_000);

    expect(editors.flatMap((editor) => editor.refused)).toEqual([]);
  });

  it("posts once for a burst of agent changes", async () => {
    for (let change = 0; change < 300; change++) {
      await host.emit("agent.status.changed", { state: "working" });
    }

    await vi.advanceTimersByTimeAsync(250);

    expect(host.posts).toEqual([
      { event: events.agentStateChanged, payload: {} },
    ]);
  });

  it("asks nothing while it is out of sight, and catches up once it shows", async () => {
    const hidden: (() => void)[] = [];
    vi.stubGlobal("requestAnimationFrame", (frame: () => void) =>
      hidden.push(frame),
    );
    const editor = await openMap("/first");
    await busyAgents(10_000);
    expect(editor.sent).toHaveLength(2);

    for (const frame of hidden.splice(0)) frame();
    await vi.advanceTimersByTimeAsync(0);

    expect(editor.sent).toHaveLength(4);
  });

  it("asks nothing once it is closed", async () => {
    const editor = await openMap("/first");
    await vi.advanceTimersByTimeAsync(5_000);
    editor.stop();

    await busyAgents(5_000);

    expect(editor.sent).toHaveLength(2);
  });

  it("asks nothing for a change in another project's work store", async () => {
    const editor = await openMap("/first");
    await vi.advanceTimersByTimeAsync(5_000);
    const before = editor.sent.length;

    host.orca.panels.post(events.workChanged, { project: "/second" });
    await vi.advanceTimersByTimeAsync(5_000);

    expect(editor.sent.length).toBe(before);
  });
});
