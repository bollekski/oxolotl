import { describe, expect, it, vi } from "vitest";
import { handleMap } from "../../src/host/plugin-worker/map-handlers.ts";
import { createSessionTracker } from "../../src/host/plugin-worker/sessions.ts";
import type { LiveWork } from "../../src/host/plugin-worker.contract/index.ts";
import { createAgentFocus } from "../../src/logic/agent-focus/index.ts";
import {
  ObservationDeniedError,
  type ObservedAgent,
  type SessionObservation,
  type StateChange,
  type ToolCall,
} from "../../src/logic/session-observation.contract/index.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";

// The live view fed by a session observation other than Orca's: a fake reports the agents, their
// state changes, tool calls and terminal lines; the fake host serves only workspaces and storage.

const project = "/projects/p";
const story = "010-ready";

/** A session observation that reports what the test tells it to. */
function fakeObservation(agents: Record<string, ObservedAgent[]>) {
  const stateListeners: ((change: StateChange) => void | Promise<void>)[] = [];
  const toolListeners: ((call: ToolCall) => void)[] = [];
  const observation: SessionObservation = {
    agents: async (workspace) => {
      const listed = agents[workspace];
      if (listed === undefined)
        throw new Error(`the fake knows no workspace ${workspace}`);
      return listed;
    },
    terminals: async () => ({ terminals: [], truncated: false }),
    read: async (terminal, lines) => {
      if (terminal === "term_denied")
        throw new ObservationDeniedError("not approved");
      return { lines: [`${terminal} ${lines}`], truncated: false };
    },
    focus: async (terminal) => terminal === "term_1",
    onStateChange: (listener) => void stateListeners.push(listener),
    onToolCall: (listener) => void toolListeners.push(listener),
  };
  return {
    observation,
    changeState: async (change: StateChange) => {
      await Promise.all(stateListeners.map((listener) => listener(change)));
    },
    callTool: (call: ToolCall) => {
      for (const listener of toolListeners) listener(call);
    },
  };
}

function workerWith(agents: Record<string, ObservedAgent[]>) {
  const host = fakeOrcaHost({
    workspaces: [{ id: "ws-1", path: project, name: "p", branch: "main" }],
  });
  const fake = fakeObservation(agents);
  const agentsChanged = vi.fn();
  handleMap(host.worker, {
    focusOf: createAgentFocus,
    itemsOf: async () => [{ id: story }],
    runsOf: () => Promise.reject(new Error("no run is indexed")),
    unreadable: (error): error is Error => false,
    sessions: createSessionTracker(host.worker, fake.observation),
    agentsChanged,
    observation: fake.observation,
  });
  return { host, fake, agentsChanged };
}

const agent: ObservedAgent = {
  terminal: "term_1",
  title: "An agent",
  agent: "agent-a",
  state: "waiting",
  stateStartedAt: 0,
  task: null,
};

describe("the live view on a fake session observation", () => {
  it("shows the fake's agents, placed at the item a reported tool call names, without asking Orca for agents", async () => {
    const { host, fake, agentsChanged } = workerWith({ "ws-1": [agent] });

    await fake.changeState({
      terminal: "term_1",
      workspace: "ws-1",
      state: "working",
    });
    fake.callTool({
      terminal: "term_1",
      input: { command: `oxo show ${story} --json` },
    });
    await vi.waitFor(() =>
      expect(host.posts).toEqual([{ event: "focus.changed", payload: {} }]),
    );

    expect(await host.request("work.live", { project })).toEqual({
      kind: "live",
      workers: { kind: "workers", workers: [] },
      agents: {
        kind: "agents",
        agents: [
          {
            terminal: "term_1",
            title: "An agent",
            agent: "agent-a",
            state: "waiting",
            focus: story,
            focusError: null,
          },
        ],
      },
    } satisfies LiveWork);
    expect(agentsChanged).toHaveBeenCalledOnce();
    expect(host.calls.map(({ method }) => method)).not.toContain("agents.list");
  });

  it.each([
    [
      "terminal.peek",
      { terminal: "term_1", lines: 3 },
      { kind: "lines", lines: ["term_1 3"], truncated: false },
    ],
    [
      "terminal.peek",
      { terminal: "term_denied", lines: 3 },
      { kind: "denied" },
    ],
    ["terminal.focus", { terminal: "term_1" }, { kind: "focused" }],
    ["terminal.focus", { terminal: "term_2" }, { kind: "not-focused" }],
  ])("answers %s %j through the fake", async (request, input, answer) => {
    const { host } = workerWith({});

    expect(await host.request(request, input)).toEqual(answer);
  });
});
