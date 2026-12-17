import { rm } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import { WorkStoreError } from "../../src/data/work-store.contract/index.ts";
import { handleMap } from "../../src/host/ui-facade/map-handlers.ts";
import { createSessionTracker } from "../../src/host/ui-facade/sessions.ts";
import { handleStartRequests } from "../../src/host/ui-facade/start-handlers.ts";
import type {
  LiveWork,
  SessionLaunch,
  SessionsList,
  StartPipelines,
  StartSettings,
} from "../../src/host/ui-facade.contract/index.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import { createAgentFocus } from "../../src/logic/agent-focus/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";
import { RunnerError } from "../../src/logic/runner.contract/index.ts";
import { createOrcaSessionObservation } from "../../src/logic/runner.orca/index.ts";
import { silentAgentActivity } from "../fake-agent-activity.ts";
import {
  type FakeOrcaHostOptions,
  fakeOrcaHost,
} from "../fake-orca-host/index.ts";
import {
  type Recording,
  recording,
  removeRunProject,
  runProject,
  runsOf,
  sessionsOf,
} from "../logic/run-project.ts";

// The worker's answers to the dialog "Start", on a project on disk with a runner that records
// what it is asked.

let project: string;
let rec: Recording;
let workspaces: Workspace[];

beforeEach(async () => {
  project = await runProject();
  rec = recording(project);
  Object.assign(rec.agents, {
    modelsFor: async () => [{ id: "m-1", efforts: ["low"] }],
  });
  workspaces = [
    { id: "ws-1", path: project, name: "run", branch: "main" },
    {
      id: "ws-session",
      path: join(project, "worktree"),
      name: "session",
      branch: "session/x",
    },
  ];
});

afterEach(() => removeRunProject(project));

const unreadable = (error: unknown): error is Error =>
  error instanceof WorkStoreError;

function workerWith(options: FakeOrcaHostOptions = {}) {
  const host = fakeOrcaHost({ workspaces, ...options });
  const observation = createOrcaSessionObservation(host.orca);
  const sessions = createSessionTracker(host.views, observation);
  handleStartRequests(host.views, {
    skills: { prepare: async () => ({ kind: "ready" }) },
    pipelinesOf: (projectDir) =>
      createPipelines(createJsonProjectSettings({ projectDir })),
    runnerOf: () => rec.runner,
    agents: rec.agents,
    runsOf: async (projectDir) => runsOf(projectDir, rec),
    sessionsOf: async (projectDir) => sessionsOf(projectDir, rec),
    unreadable,
    sessions,
  });
  handleMap(host.views, {
    focusOf: createAgentFocus,
    itemsOf: async () => [],
    runsOf: async (projectDir) => runsOf(projectDir, rec),
    recordedRunsOf: async () => [],
    unreadable,
    sessions,
    agentsChanged: () => {},
    observation,
    activity: silentAgentActivity,
  });
  return { host, sessions };
}

const single = {
  item: "010-ready",
  agent: "claude",
  model: "haiku",
  effort: null,
  prompt: "Look at it.",
  worktree: true,
};

const noAgent = { model: null, effort: null };

describe("start.pipelines", () => {
  it("names each pipeline's coordinator and steps, and the installed agents", async () => {
    const { host } = workerWith();

    expect(await host.request("start.pipelines", { project })).toEqual({
      kind: "pipelines",
      pipelines: [
        {
          name: "default",
          usable: {
            coordinator: { agent: "agent-a", ...noAgent },
            fix: { id: "fix", kind: "fix", agent: "agent-a", ...noAgent },
            steps: [
              {
                id: "build",
                kind: "build",
                agent: "agent-a",
                ...noAgent,
              },
              {
                id: "verify",
                kind: "verify",
                agent: "agent-a",
                ...noAgent,
              },
            ],
          },
        },
      ],
      agents: {
        kind: "agents",
        agents: [{ agent: "agent-a", models: ["m-1"], efforts: ["low"] }],
      },
    });
  });

  it("carries model-specific efforts to the dialog", async () => {
    rec.agents.modelsFor = async () => [
      { id: "new", efforts: ["high", "persistent"] },
      { id: "previous", efforts: ["high"] },
    ];
    const { host } = workerWith();
    expect(await host.request("start.pipelines", { project })).toMatchObject({
      agents: {
        kind: "agents",
        agents: [
          {
            agent: "agent-a",
            effortsByModel: { new: ["high", "persistent"], previous: ["high"] },
          },
        ],
      },
    });
  });

  it("keeps the pipelines when the runner cannot name the agents", async () => {
    rec.runner.installedAgents = async () => {
      throw new RunnerError("runtime_unavailable", "Orca does not answer");
    };
    const { host } = workerWith();

    const answer = (await host.request("start.pipelines", {
      project,
    })) as StartPipelines;

    expect(answer).toMatchObject({
      kind: "pipelines",
      agents: { kind: "error", cause: "Orca does not answer" },
    });
  });

  it("reports an empty pipeline list with agent offers when no pipeline is configured", async () => {
    await rm(join(project, ".oxolotl/pipelines/default.json"));
    const { host } = workerWith();

    expect(await host.request("start.pipelines", { project })).toEqual({
      kind: "pipelines",
      pipelines: [],
      agents: {
        kind: "agents",
        agents: [{ agent: "agent-a", models: ["m-1"], efforts: ["low"] }],
      },
    });
  });
});

it("loads talk defaults and agents without opening pipelines or session templates", async () => {
  const host = fakeOrcaHost({
    workspaces,
    settings: { agent: "codex", promptRaw: "Shape {id}." },
  });
  handleStartRequests(host.views, {
    skills: { prepare: async () => ({ kind: "ready" }) },
    pipelinesOf: () => {
      throw new Error("unexpected pipeline lookup");
    },
    runnerOf: () => rec.runner,
    agents: rec.agents,
    runsOf: async () => {
      throw new Error("unexpected run lookup");
    },
    sessionsOf: async () => {
      throw new Error("unexpected template lookup");
    },
    unreadable,
    sessions: createSessionTracker(
      host.views,
      createOrcaSessionObservation(host.orca),
    ),
  });
  expect(
    await host.request("start.talk", { project, item: "feature" }),
  ).toMatchObject({
    kind: "talk",
    agents: { kind: "agents", agents: [{ agent: "agent-a" }] },
    defaults: { kind: "defaults", talkPrompts: { raw: "Shape feature." } },
  });
});

describe("start.settings", () => {
  it("answers the defaults of the settings, the prompt with the item and the step briefs", async () => {
    const { host } = workerWith({
      settings: {
        agent: "codex",
        codexModel: "m-1",
        codexEffort: "high",
        promptSession: "Take {id}.",
        promptInfo: "Ask me about {id}.",
      },
    });

    const answer = (await host.request("start.settings", {
      project,
      item: "010-ready",
    })) as StartSettings;

    expect(answer).toMatchObject({
      defaults: {
        kind: "defaults",
        agent: "codex",
        byAgent: {
          codex: { model: "m-1", effort: "high" },
          claude: { model: "", effort: "" },
        },
        prompt: "Take 010-ready.",
        talkPrompts: {
          "ready-for-human": null,
          "needs-info": "Ask me about 010-ready.",
          "needs-triage": null,
          raw: null,
        },
      },
      steps: {
        kind: "prompts",
        prompts: [{ step: "build" }, { step: "verify" }],
      },
    });
  });

  it("keeps the step briefs when a setting is unusable", async () => {
    const { host } = workerWith({ settings: { agent: "other" } });

    expect(
      await host.request("start.settings", { project, item: "010-ready" }),
    ).toMatchObject({
      defaults: { kind: "setting", fault: { fault: "unknown-agent" } },
      steps: { kind: "prompts" },
    });
  });
});

describe("session.launch and sessions.list", () => {
  const launch = (host: ReturnType<typeof workerWith>["host"]) =>
    host.request("session.launch", {
      project,
      ...single,
    }) as Promise<SessionLaunch>;
  const list = (host: ReturnType<typeof workerWith>["host"]) =>
    host.request("sessions.list", { project }) as Promise<SessionsList>;

  it("keeps the session it started, across a restart, while Orca lists its terminal", async () => {
    const openTerminals = { "ws-session": { ids: ["term_session_1"] } };
    const { host } = workerWith({ openTerminals });

    expect(await launch(host)).toEqual({
      kind: "launched",
      terminal: "term_session_1",
    });
    expect(host.posts).toEqual([
      { event: "sessions.changed", payload: { project } },
    ]);

    const restarted = host.restart();
    handleStartRequests(restarted.views, {
      skills: { prepare: async () => ({ kind: "ready" }) },
      pipelinesOf: () => {
        throw new Error("not asked");
      },
      runnerOf: () => rec.runner,
      agents: rec.agents,
      runsOf: () => Promise.reject(new Error("not asked")),
      sessionsOf: () => Promise.reject(new Error("not asked")),
      unreadable,
      sessions: createSessionTracker(
        restarted.views,
        createOrcaSessionObservation(restarted.orca),
      ),
    });
    expect(await list(restarted)).toEqual({
      kind: "sessions",
      sessions: [
        {
          terminal: "term_session_1",
          item: "010-ready",
          agent: "claude",
          model: "haiku",
          effort: null,
          started: expect.any(String),
        },
      ],
    });
  });

  it("posts sessions.changed once the sweep finds the terminal closed", async () => {
    const openTerminals = { "ws-session": { ids: ["term_session_1"] } };
    const { host, sessions } = workerWith({ openTerminals });
    await launch(host);
    await sessions.sweep();
    expect(host.posts).toHaveLength(1);

    openTerminals["ws-session"].ids = [];
    await sessions.sweep();
    await sessions.sweep();

    expect(host.posts).toHaveLength(2);
    expect(await list(host)).toEqual({ kind: "sessions", sessions: [] });
    expect(host.storage.get(`sessions:${project}`)).toMatchObject([
      { terminal: "term_session_1", ended: expect.any(String) },
    ]);
  });

  it("keeps a session a cut terminal list leaves out", async () => {
    const { host } = workerWith({
      openTerminals: { "ws-session": { ids: [], truncated: true } },
    });
    await launch(host);

    expect(await list(host)).toMatchObject({
      sessions: [{ terminal: "term_session_1" }],
    });
  });

  it("keeps a session while one of several workspaces of its folder lists its terminal", async () => {
    workspaces.push({
      id: "ws-second",
      path: join(project, "worktree"),
      name: "second",
      branch: "session/x",
    });
    const { host } = workerWith({
      openTerminals: {
        "ws-session": { ids: ["term_session_1"] },
        "ws-second": { ids: ["term_other"] },
      },
    });
    await launch(host);

    expect(await list(host)).toMatchObject({
      sessions: [{ terminal: "term_session_1" }],
    });
  });

  it("answers no session while Orca lists its workspace no more, and keeps it", async () => {
    const { host } = workerWith();
    await launch(host);
    workspaces.splice(1, 1);

    expect(await list(host)).toEqual({ kind: "sessions", sessions: [] });
    expect(host.storage.get(`sessions:${project}`)).toMatchObject([
      { ended: null },
    ]);
  });

  it("starts a session without a worktree in the project's workspace", async () => {
    const { host } = workerWith();

    await host.request("session.launch", {
      project,
      ...single,
      worktree: false,
    });

    expect(rec.runner.sessions).toEqual([
      expect.objectContaining({ workspace: project }),
    ]);
  });

  it("says why the project refused the session and keeps nothing", async () => {
    rec.checkouts.uncommitted = async (files) => files;
    const { host } = workerWith();

    expect(await launch(host)).toMatchObject({
      kind: "refused",
      cause: expect.stringContaining("Not committed"),
    });
    expect(host.storage.has(`sessions:${project}`)).toBe(false);
  });

  it("names a broken entry of the storage", async () => {
    const { host } = workerWith({
      storage: { [`sessions:${project}`]: { broken: true } },
    });

    expect(await list(host)).toMatchObject({
      kind: "error",
      cause: expect.stringContaining(`sessions:${project}`),
    });
  });

  it("refuses an effort without a model", async () => {
    const { host } = workerWith();

    await expect(
      host.request("session.launch", {
        project,
        ...single,
        model: null,
        effort: "low",
      }),
    ).rejects.toThrow("session.launch needs");
  });

  it("gives work.live the workspace's agents while Orca refuses to list terminals", async () => {
    const { host } = workerWith({
      agents: { "ws-1": [] },
      refusals: {
        "terminal.list": { code: "capability_denied", message: "not granted" },
      },
    });
    await launch(host);

    expect(await host.request("work.live", { project })).toMatchObject({
      agents: { kind: "agents", agents: [] },
    });
    expect(await list(host)).toEqual({ kind: "error", cause: "not granted" });
  });

  it("gives work.live the agent of a session that works in a worktree", async () => {
    const agentIn = (terminalId: string) => ({
      terminalId,
      title: "Session",
      agent: "claude",
      state: "working" as const,
      stateStartedAt: 0,
    });
    const { host } = workerWith({
      openTerminals: { "ws-session": { ids: ["term_session_1"] } },
      agents: {
        "ws-1": [],
        "ws-session": [agentIn("term_session_1"), agentIn("term_other")],
      },
    });
    await launch(host);

    const live = (await host.request("work.live", { project })) as LiveWork;

    expect(live).toMatchObject({
      agents: {
        kind: "agents",
        agents: [{ terminal: "term_session_1", focus: null }],
      },
    });
    expect(
      live.kind === "live" && live.agents.kind === "agents"
        ? live.agents.agents
        : [],
    ).toHaveLength(1);
  });
});
