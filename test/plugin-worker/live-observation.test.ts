import { describe, expect, it, vi } from "vitest";
import { handleMap } from "../../src/host/ui-facade/map-handlers.ts";
import { createSessionTracker } from "../../src/host/ui-facade/sessions.ts";
import type { LiveWork } from "../../src/host/ui-facade.contract/index.ts";
import { createAgentFocus } from "../../src/logic/agent-focus/index.ts";
import {
  ObservationDeniedError,
  type ObservedAgent,
  type SessionObservation,
  type StateChange,
} from "../../src/logic/session-observation.contract/index.ts";
import { fakeAgentActivity } from "../fake-agent-activity.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";

// The live view fed by a session observation other than Orca's: a fake reports the agents, their
// state changes and terminal lines, a fake agent activity the tool calls; the fake host serves only
// workspaces and storage.

const project = "/projects/p";
const story = "010-ready";

/** A session observation that reports what the test tells it to. */
function fakeObservation(agents: Record<string, ObservedAgent[]>) {
  const stateListeners: ((change: StateChange) => void | Promise<void>)[] = [];
  const observation: SessionObservation = {
    agents: async (workspace) => {
      const listed = agents[workspace];
      if (listed === undefined)
        throw new Error(`the fake knows no workspace ${workspace}`);
      return listed;
    },
    terminals: async (workspace) => ({
      terminals: (agents[workspace] ?? []).flatMap(({ terminal }) =>
        terminal === null ? [] : [terminal],
      ),
      truncated: false,
    }),
    read: async (terminal, lines) => {
      if (terminal === "term_denied")
        throw new ObservationDeniedError("not approved");
      return { lines: [`${terminal} ${lines}`], truncated: false };
    },
    focus: async (terminal) => terminal === "term_1",
    onStateChange: (listener) => void stateListeners.push(listener),
  };
  return {
    observation,
    changeState: async (change: StateChange) => {
      await Promise.all(stateListeners.map((listener) => listener(change)));
    },
  };
}

const mainWorkspace = {
  id: "ws-1",
  path: project,
  name: "p",
  branch: "main",
};

function workerWith(
  agents: Record<string, ObservedAgent[]>,
  workspaces = [mainWorkspace],
) {
  const host = fakeOrcaHost({ workspaces });
  const fake = fakeObservation(agents);
  const agentsChanged = vi.fn();
  const activity = fakeAgentActivity();
  // The terminal's focus is the host's navigation; here it asks the fake.
  const views = {
    ...host.views,
    navigation: {
      focusTerminal: (terminal: string) => fake.observation.focus(terminal),
      openFile: () => Promise.reject(new Error("the scenario opens no file")),
      toggleSourceControl: () =>
        Promise.reject(new Error("the scenario opens no view")),
    },
  };
  const sessions = createSessionTracker(views, fake.observation);
  handleMap(views, {
    focusOf: createAgentFocus,
    itemsOf: async () => [{ id: story }],
    runsOf: () => Promise.reject(new Error("no run is indexed")),
    recordedRunsOf: async () => [],
    unreadable: (error): error is Error => false,
    sessions,
    agentsChanged,
    observation: fake.observation,
    activity,
  });
  return { host, fake, activity, agentsChanged, sessions };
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
    const { host, fake, activity, agentsChanged } = workerWith({
      "ws-1": [agent],
    });

    await fake.changeState({
      terminal: "term_1",
      workspace: "ws-1",
      state: "working",
    });
    await activity.report({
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

  it("shows the agent of a session in another workspace of the project's folder", async () => {
    const { host, sessions } = workerWith(
      { "ws-1": [], "ws-2": [agent, { ...agent, terminal: "term_other" }] },
      [mainWorkspace, { ...mainWorkspace, id: "ws-2", name: "second" }],
    );
    await sessions.record(project, {
      terminal: "term_1",
      item: story,
      agent: "agent-a",
      model: null,
      effort: null,
      started: "2026-12-08T00:00:00.000Z",
      folder: project,
    });

    expect(await host.request("work.live", { project })).toMatchObject({
      agents: { kind: "agents", agents: [{ terminal: "term_1" }] },
    });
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
