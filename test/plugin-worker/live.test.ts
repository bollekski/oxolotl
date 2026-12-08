import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import { createGitRunCheckouts } from "../../src/data/run-checkouts.git/index.ts";
import { createGitRunReports } from "../../src/data/run-reports.git/index.ts";
import { WorkStoreError } from "../../src/data/work-store.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { waitingAgentCount } from "../../src/host/plugin-ui/map/live-model.ts";
import { handleRequests } from "../../src/host/plugin-worker/handlers.ts";
import { handleMap } from "../../src/host/plugin-worker/map-handlers.ts";
import type { ListedAgent } from "../../src/host/plugin-worker/orca.ts";
import { createSessionTracker } from "../../src/host/plugin-worker/sessions.ts";
import type { LiveWork } from "../../src/host/plugin-worker.contract/index.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";
import { createAgentFocus } from "../../src/logic/agent-focus/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import {
  createOrcaRunner,
  createOrcaSessionObservation,
} from "../../src/logic/runner.orca/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import {
  type FakeOrcaHostOptions,
  fakeOrcaHost,
} from "../fake-orca-host/index.ts";
import { pipelinesAt, settingsAt, untouched } from "../logic/run-stubs.ts";

// What the map shows live: the workers of runs from the tasks agents.list names for Orca's agents
// (1.4.287, 2026-12-03) and the default pipeline, with test/fake-orca/orca as Orca's CLI, and the
// agents of the workspace with the work item each one's tool calls name, from the events and the
// tool hook of the fake of the Orca host.

const project = join(import.meta.dirname, "../fixtures/run");
const fakeOrca = join(import.meta.dirname, "../fake-orca/orca");
const story = "010-ready";
const workspace: Workspace = {
  id: "ws-1",
  path: project,
  name: "run",
  branch: "main",
  projectId: "repo-1",
};
/** The worktree a run of the project works in, a workspace of its own. */
const worktree: Workspace = {
  id: "ws-run",
  path: "/worktrees/run",
  name: "run/010-ready",
  branch: "run/010-ready",
  projectId: "repo-1",
};
const fixer = "term_7dcbe8c6-23b9-4d16-9896-a2f1c2b26dd1";

let dir: string;
const saved = { ...process.env };

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "oxolotl-live-"));
  process.env.FAKE_ORCA_LOG = join(dir, "calls.jsonl");
});

afterEach(async () => {
  process.env = { ...saved };
  await rm(dir, { recursive: true, force: true });
});

/** The worker as main.ts composes it, with the fake CLI as Orca's. */
function workerWith(options: FakeOrcaHostOptions) {
  const host = fakeOrcaHost({ workspaces: [workspace], ...options });
  const runsOf = async (projectDir: string) => {
    const settings = createJsonProjectSettings({ projectDir });
    return createRuns({
      work: workOf(projectDir),
      pipelines: createPipelines(settings),
      settings,
      pipelinesAt,
      settingsAt,
      runner: createOrcaRunner({
        cli: fakeOrca,
        repoDir: projectDir,
        agents: createBuiltinAgentCatalog(),
      }),
      agents: createBuiltinAgentCatalog(),
      reports: createGitRunReports({ projectDir }),
      checkouts: createGitRunCheckouts({ projectDir }),
      workAt: () => Promise.reject(new Error("the map starts no run")),
      evolution: { canaries: async () => [] },
      evolutionAt: () => Promise.reject(new Error("the map merges no run")),
      cli: cliName,
    });
  };
  const unreadable = (error: unknown): error is Error =>
    error instanceof WorkStoreError;
  handleRequests(host.worker, {
    read: () => Promise.reject(new Error("not read here")),
    watch: () => Promise.reject(new Error("not watched here")),
    locationOf: () => Promise.reject(new Error("not opened here")),
    unreadable,
  });
  const agentsChanged = vi.fn();
  const observation = createOrcaSessionObservation(host.orca);
  handleMap(host.worker, {
    focusOf: createAgentFocus,
    itemsOf: (projectDir) => workOf(projectDir).status(),
    runsOf,
    unreadable,
    sessions: createSessionTracker(host.worker, observation),
    agentsChanged,
    observation,
  });
  return Object.assign(host, { agentsChanged });
}

const workOf = (projectDir: string) =>
  createWork(
    createMarkdownWorkStore({
      projectDir,
      workDir: "reqs",
      checkouts: untouched.checkouts,
    }),
    createMarkdownDocumentStore({ projectDir }),
    () => "2026-11-25",
  );

const agent = (over: Partial<ListedAgent>): ListedAgent => ({
  terminalId: "term_1",
  title: "An agent",
  agent: "claude",
  state: "working",
  stateStartedAt: 0,
  ...over,
});

const indexed = {
  [`runs:${project}`]: [
    {
      runId: "run_71c663abf176",
      items: [story],
      pipeline: "default",
      worktree: true,
      coordinator: "term_c",
      started: "2026-11-25T09:00:00.000Z",
      merged: false,
    },
  ],
};

describe("work.live", () => {
  const ask = async (host: ReturnType<typeof workerWith>) =>
    (await host.request("work.live", { project })) as LiveWork;

  it("counts waiting and blocked agents from agents.list, counting a run worker once", async () => {
    const host = workerWith({
      storage: indexed,
      agents: {
        "ws-1": [
          agent({
            terminalId: fixer,
            state: "blocked",
            task: { title: `${story} build` },
          }),
          agent({ terminalId: null, state: "waiting" }),
          agent({ terminalId: "term_working", state: "working" }),
          agent({ terminalId: "term_done", state: "done" }),
        ],
      },
    });

    const answer = await ask(host);
    expect(answer).toMatchObject({
      workers: {
        kind: "workers",
        workers: [{ terminal: fixer, state: "blocked" }],
      },
    });
    expect(waitingAgentCount(answer)).toBe(2);
  });

  it("gives the story whose task a worker holds that worker, with its step, the step's agent and Orca's state of its terminal in the run's worktree", async () => {
    const host = workerWith({
      workspaces: [workspace, worktree],
      storage: indexed,
      agents: {
        "ws-1": [agent({ terminalId: "term_x", task: { title: "Other" } })],
        "ws-run": [
          agent({
            terminalId: fixer,
            state: "waiting",
            task: { title: `${story} fix-1` },
          }),
          agent({ terminalId: "term_v", task: null }),
        ],
      },
    });

    expect(await ask(host)).toEqual({
      kind: "live",
      workers: {
        kind: "workers",
        workers: [
          {
            story,
            step: "fix",
            agent: "claude",
            terminal: fixer,
            state: "waiting",
          },
        ],
      },
      agents: {
        kind: "agents",
        agents: [expect.objectContaining({ terminal: "term_x" })],
      },
    });
  });

  it("calls no Orca CLI for the workers of the indexed runs", async () => {
    const host = workerWith({
      workspaces: [workspace, worktree],
      storage: indexed,
      agents: {
        "ws-1": [],
        "ws-run": [
          agent({ terminalId: fixer, task: { title: `${story} fix-1` } }),
        ],
      },
    });

    await ask(host);

    await expect(access(process.env.FAKE_ORCA_LOG ?? "")).rejects.toThrow(
      /ENOENT/,
    );
  });

  it("takes no agent of another project's workspace as a worker", async () => {
    const other = { ...worktree, id: "ws-other", projectId: "repo-2" };
    const host = workerWith({
      workspaces: [workspace, other],
      storage: indexed,
      agents: {
        "ws-1": [],
        "ws-other": [
          agent({ terminalId: fixer, task: { title: `${story} fix-1` } }),
        ],
      },
    });

    expect(await ask(host)).toMatchObject({
      workers: { kind: "workers", workers: [] },
    });
  });

  it("reads the steps of a run's tasks from the pipeline the index names for it", async () => {
    const [run] = indexed[`runs:${project}`] ?? [];
    const host = workerWith({
      storage: { [`runs:${project}`]: [{ ...run, pipeline: "gone" }] },
      agents: { "ws-1": [] },
    });

    expect(await ask(host)).toMatchObject({
      workers: { kind: "error", cause: expect.stringContaining("gone") },
    });
  });

  it("asks the runner nothing while the editor started no run", async () => {
    const host = workerWith({ agents: { "ws-1": [] } });

    expect(await ask(host)).toMatchObject({
      workers: { kind: "workers", workers: [] },
    });
  });

  it("names Orca's refusal of the agents instead of workers of the indexed runs", async () => {
    const host = workerWith({
      storage: indexed,
      refusals: {
        "agents.list": {
          code: "consent_required",
          message: "approve agent:read",
        },
      },
    });

    expect(await ask(host)).toMatchObject({
      workers: { kind: "error", cause: "approve agent:read" },
    });
  });

  it("lists the agents Orca runs in the project's workspace, none of them placed before a turn", async () => {
    const agents = [
      agent({ terminalId: "term_1", title: "Review", state: "waiting" }),
      agent({ terminalId: null, title: null, agent: null, state: "done" }),
    ];
    const host = workerWith({ agents: { "ws-1": agents } });

    expect(await ask(host)).toMatchObject({
      agents: {
        kind: "agents",
        agents: [
          {
            terminal: "term_1",
            title: "Review",
            agent: "claude",
            state: "waiting",
            focus: null,
            focusError: null,
          },
          { terminal: null, title: null, agent: null, state: "done" },
        ],
      },
    });
  });

  it("says why Orca refused the agents and still answers the workers", async () => {
    const host = workerWith({
      refusals: {
        "agents.list": {
          code: "consent_required",
          message: "approve agent:read",
        },
      },
    });

    expect(await ask(host)).toEqual({
      kind: "live",
      workers: { kind: "workers", workers: [] },
      agents: { kind: "error", cause: "approve agent:read" },
    });
  });
});

describe("the runner reads", () => {
  it("hear every change of an agent's state, one without a terminal included", async () => {
    const host = workerWith({});

    await host.emit("agent.status.changed", { state: "done" });

    expect(host.agentsChanged).toHaveBeenCalledOnce();
  });
});

describe("the focus of an agent", () => {
  const listed = { "ws-1": [agent({ terminalId: "term_1" })] };
  const working = {
    terminalId: "term_1",
    workspaceListId: "ws-1",
    state: "working",
  };
  const reads = (input: unknown) => ({ terminalId: "term_1", input });
  const focusOf = async (host: ReturnType<typeof workerWith>) => {
    const answer = (await host.request("work.live", { project })) as LiveWork;
    if (answer.kind !== "live" || answer.agents.kind !== "agents")
      throw new Error(`no agents in ${JSON.stringify(answer)}`);
    return answer.agents.agents[0];
  };

  it("places it at the item a tool call shows through oxo by its id, and tells the editor", async () => {
    const host = workerWith({ agents: listed });

    await host.emit("agent.status.changed", working);
    host.hook(
      "agent.tool.after",
      reads({ command: `oxo show ${story} --json` }),
    );

    await vi.waitFor(() =>
      expect(host.posts).toEqual([{ event: "focus.changed", payload: {} }]),
    );
    expect(await focusOf(host)).toMatchObject({ focus: story });
  });

  it("says why it cannot place an agent whose workspace Orca does not list, and logs it", async () => {
    const host = workerWith({ agents: listed });

    await host.emit("agent.status.changed", {
      ...working,
      workspaceListId: "gone",
    });

    expect(await focusOf(host)).toMatchObject({
      focus: null,
      focusError: expect.stringContaining("gone"),
    });
    expect(host.logs).toEqual([expect.stringContaining("gone")]);
  });

  it("says why it cannot place an agent of an event without a workspace", async () => {
    const host = workerWith({ agents: listed });

    await host.emit("agent.status.changed", {
      terminalId: "term_1",
      state: "working",
    });

    expect(await focusOf(host)).toMatchObject({
      focusError: expect.stringContaining("no workspace"),
    });
  });

  it("leaves an event without a terminal alone", async () => {
    const host = workerWith({ agents: listed });

    await host.emit("agent.status.changed", { state: "working" });
    host.hook("agent.tool.after", { input: story });

    expect(host.posts).toEqual([]);
    expect(host.logs).toEqual([]);
  });
});

describe("terminal.focus and terminal.peek", () => {
  it("brings the badge's terminal to the front", async () => {
    const host = workerWith({ terminals: { term_7: ["a"] } });

    expect(
      await host.request("terminal.focus", { terminal: "term_7" }),
    ).toEqual({ kind: "focused" });
    expect(host.calls.at(-1)).toEqual({
      method: "terminal.focus",
      params: { terminalId: "term_7" },
    });
  });

  it("reads the terminal's newest lines", async () => {
    const host = workerWith({ terminals: { term_7: ["one", "two", "three"] } });

    expect(
      await host.request("terminal.peek", { terminal: "term_7", lines: 2 }),
    ).toEqual({ kind: "lines", lines: ["two", "three"], truncated: true });
  });

  it("says the read is denied while the user has not approved it", async () => {
    const host = workerWith({
      refusals: {
        "terminal.read": {
          code: "capability_denied",
          message: "terminal:read",
        },
      },
    });

    expect(
      await host.request("terminal.peek", { terminal: "term_7", lines: 80 }),
    ).toEqual({ kind: "denied" });
  });

  it("rejects a peek without a sensible number of lines", async () => {
    const host = workerWith({});

    await expect(
      host.request("terminal.peek", { terminal: "term_7", lines: 0 }),
    ).rejects.toThrow(/integer from 1 to 2000/);
  });
});
