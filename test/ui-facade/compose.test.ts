import { describe, expect, it, vi } from "vitest";
import {
  type ProjectSettings,
  ProjectSettingsError,
} from "../../src/data/project-settings.contract/index.ts";
import { createUiFacade } from "../../src/host/ui-facade/index.ts";
import {
  type HostCapabilities,
  type LiveWork,
  type ProjectServices,
  pipelineRequests,
  projectSettingsRequests,
  type RunsStarted,
  requests,
  runsRequests,
  type StatusView,
  type TerminalFocus,
  type ViewHost,
} from "../../src/host/ui-facade.contract/index.ts";
import type { JsonValue } from "../../src/host/ui-state.contract/index.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import type { AgentFocus } from "../../src/logic/agent-focus.contract/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";
import type {
  KnownRun,
  RunRequest,
  Runs,
} from "../../src/logic/pipeline.contract/index.ts";
import type { Runner } from "../../src/logic/runner.contract/index.ts";
import type {
  ObservedAgent,
  SessionObservation,
} from "../../src/logic/session-observation.contract/index.ts";
import { silentAgentActivity } from "../fake-agent-activity.ts";

// Story portable-views/050: the facade answers the views from fakes of every contract it takes,
// with no host program and no project on disk.

const project = "/work/shop";
const workspace: Workspace = {
  id: "ws-1",
  path: project,
  name: "shop",
  branch: "main",
  projectId: "shop",
};
const story = "cart/010-checkout";

/** A fake of a contract the scenario never calls: any use fails the test and names it. */
function untouched<T extends object>(what: string): T {
  return new Proxy({} as T, {
    get: (_, member) => {
      throw new Error(`the scenario uses ${what}.${String(member)}`);
    },
  });
}

const worker: ObservedAgent = {
  terminal: "term-worker",
  title: "worker",
  agent: "builder",
  state: "working",
  stateStartedAt: 1_000,
  task: `${story} build`,
};

function fakeHost(): ViewHost {
  class Log {
    #line = "Project opened";

    async readLog() {
      return this.#line;
    }
  }

  const entries = new Map<string, JsonValue>();
  return Object.assign(new Log(), {
    workspaces: {
      list: async () => [workspace],
      focused: async () => workspace,
    },
    uiState: {
      place: "the test's state",
      get: async (dir, entry) => entries.get(`${entry}:${dir}`) ?? null,
      set: async (dir, entry, value) => {
        entries.set(`${entry}:${dir}`, value);
      },
    },
    userSettings: {
      update: async () => {
        throw new Error("unexpected settings write");
      },
      get: async () => undefined,
    },
    agentSettings: { builder: { model: "builderModel", effort: null } },
    navigation: null,
    status: null,
    post: () => {},
    log: (message) => {
      throw new Error(`the facade logged: ${message}`);
    },
  } satisfies Omit<ViewHost, "readLog">);
}

/** Runs that start one run of the requested items and name the worker of its build step. */
function fakeRuns(started: RunRequest[]): Runs {
  return {
    ...untouched<Runs>("runs"),
    start: async (request) => {
      started.push(request);
      return [
        {
          story,
          stories: request.items,
          pipeline: request.pipeline,
          runId: "run-1",
          worktree: { path: "/work/shop-run-1", branch: "run-1" },
          tasks: [],
          coordinator: { handle: "term-coordinator" },
        },
      ];
    },
    pointsOf: async () => [],
    recordPoint: async () => {
      throw new Error("Unexpected point");
    },
    atWork: async (known: KnownRun[]) =>
      known.map(({ story: item, runId }) => ({
        story: item,
        runId,
        step: "build",
        agent: "builder",
        worker: "term-worker",
      })),
  };
}

function fakeObservation(): SessionObservation {
  return {
    agents: async (id) => (id === workspace.id ? [worker] : []),
    terminals: async () => ({ terminals: [], truncated: false }),
    read: async () => {
      throw new Error("the scenario reads no terminal");
    },
    focus: async () => true,
    onStateChange: () => {},
  };
}

function fakeServices(runs: Runs): ProjectServices {
  class RunService {
    #runs: Runs;

    constructor(runs: Runs) {
      this.#runs = runs;
    }

    async runsOf() {
      return this.#runs;
    }
  }

  const focus: AgentFocus = {
    status: async () => {},
    tool: async () => {},
    place: (terminal) => ({
      item: terminal === worker.terminal ? story : null,
      problem: null,
    }),
  };
  const refuse = (what: string) => () => {
    throw new Error(`the scenario uses ${what}`);
  };
  return Object.assign(new RunService(runs), {
    actionsOf: async () => [],
    recordedRunsOf: async () => [],
    workList: refuse("workList"),
    watches: () => refuse("a watch"),
    locationOf: refuse("locationOf"),
    workOf: refuse("workOf"),
    requirementsOf: refuse("requirementsOf"),
    pipelinesOf: () => untouched("pipelines"),
    sessionsOf: async () => untouched("sessions"),
    runnerOf: () => untouched("runner"),
    unmetInRun: refuse("unmetInRun"),
    isRunBranchMerged: refuse("isRunBranchMerged"),
    evolutionOf: refuse("evolutionOf"),
    runSettings: {
      worktree: async () => true,
      saveWorktree: refuse("saveWorktree"),
    },
    settingsOf: refuse("settingsOf"),
    skills: {
      prepare: async () => ({ kind: "ready" }),
      list: refuse("skills.list"),
      remove: refuse("skills.remove"),
    },
    companionPrompt: async (session) => `Watch ${session}`,
    cli: () => "oxo-under-test",
    now: () => "2026-12-08 10:00",
    agents: untouched("agents"),
    focusOf: () => focus,
    observation: fakeObservation(),
    activity: silentAgentActivity,
    unreadable: (error): error is Error => false,
  } satisfies Omit<ProjectServices, "runsOf">);
}

describe("UI facade composed from fakes (story portable-views/050)", () => {
  it("starts a run and then shows its worker live on the map", async () => {
    const started: RunRequest[] = [];
    const facade = createUiFacade(fakeHost(), fakeServices(fakeRuns(started)));

    const start = (await facade.answer(runsRequests.runsStart, {
      project,
      items: [story],
      pipeline: "default",
      worktree: true,
      parallel: false,
      max: null,
      only: {},
      setups: {},
      coordinator: null,
    })) as RunsStarted;
    const live = (await facade.answer(requests.workLive, {
      project,
    })) as LiveWork;

    expect(start).toEqual({ kind: "started", runId: "run-1" });
    expect(started).toEqual([
      {
        items: [story],
        pipeline: "default",
        worktree: true,
        parallel: false,
        max: null,
        only: {},
        setups: {},
        coordinator: null,
      },
    ]);
    expect(live).toEqual({
      kind: "live",
      workers: {
        kind: "workers",
        workers: [
          {
            story,
            step: "build",
            agent: "builder",
            terminal: "term-worker",
            state: "working",
          },
        ],
      },
      agents: {
        kind: "agents",
        agents: [
          {
            terminal: "term-worker",
            title: "worker",
            agent: "builder",
            state: "working",
            focus: story,
            focusError: null,
          },
        ],
      },
    });
  });

  it("names the requests it answers and refuses any other", async () => {
    const facade = createUiFacade(fakeHost(), fakeServices(fakeRuns([])));

    expect(facade.requests).toContain(requests.workLive);
    expect(facade.requests).toContain(runsRequests.runsStart);
    await expect(facade.answer("work.unknown", {})).rejects.toThrow(
      /answers no request work\.unknown/,
    );
  });

  it("uses the host's log method with the host as receiver", async () => {
    const facade = createUiFacade(fakeHost(), fakeServices(fakeRuns([])));

    await expect(facade.answer(requests.pluginLog, {})).resolves.toBe(
      "Project opened",
    );
  });

  it("rejects through the promise when a handler throws during parsing", async () => {
    const facade = createUiFacade(fakeHost(), fakeServices(fakeRuns([])));

    await expect(
      facade.answer(projectSettingsRequests.read, {}),
    ).rejects.toThrow('A request needs {"project": <absolute folder> | null}');
  });
});

// Story portable-views/130-native-forms: the empty state of the views "Pipelines".
describe("the pipelines of a project", () => {
  function answerWith(pipelines: ProjectSettings["pipelines"]) {
    const settings: ProjectSettings = {
      ...untouched<ProjectSettings>("settings"),
      pipelines,
    };
    const runner: Runner = {
      ...untouched<Runner>("runner"),
      defaultAgent: "builder",
      installedAgents: async () => [],
    };
    const services = Object.assign(fakeServices(fakeRuns([])), {
      pipelinesOf: () => createPipelines(settings),
      runnerOf: () => runner,
      unreadable: (error: unknown): error is Error =>
        error instanceof ProjectSettingsError,
    });
    const facade = createUiFacade(fakeHost(), services);
    return facade.answer(pipelineRequests.pipelinesSetups, { project });
  }

  it("answers a project without a pipeline file as empty", async () => {
    expect(await answerWith(async () => [])).toEqual({
      kind: "pipelines",
      pipelines: [],
      agents: { kind: "agents", agents: [] },
      defaultAgent: "builder",
    });
  });

  it("answers a broken pipeline file as an error", async () => {
    const broken = async () => {
      throw new ProjectSettingsError("default.json: invalid JSON");
    };

    expect(await answerWith(broken)).toEqual({
      kind: "error",
      cause: "default.json: invalid JSON",
    });
  });
});

describe("a host without optional capabilities (story portable-views/080)", () => {
  /** An observation that fails the test on any read, and keeps its listeners for the test to call. */
  function watchedObservation() {
    const listeners: (() => void)[] = [];
    const observation: SessionObservation = {
      ...fakeObservation(),
      agents: vi.fn(fakeObservation().agents),
      terminals: vi.fn(fakeObservation().terminals),
      onStateChange: (listener) =>
        void listeners.push(() =>
          listener({
            terminal: "term-worker",
            workspace: workspace.id,
            state: "done",
          }),
        ),
    };
    return {
      observation,
      changeStates: () => {
        for (const listener of listeners) listener();
      },
    };
  }

  it("reports neither capability and refuses to focus a terminal", async () => {
    const facade = createUiFacade(fakeHost(), fakeServices(fakeRuns([])));

    expect(await facade.answer(requests.hostCapabilities, {})).toEqual({
      navigation: false,
      status: false,
    } satisfies HostCapabilities);
    expect(
      await facade.answer(requests.terminalFocus, { terminal: "term-worker" }),
    ).toEqual({
      kind: "error",
      cause:
        "The program that shows these views cannot open files or bring terminals to the front. Switch to the agent's terminal yourself.",
    } satisfies TerminalFocus);
  });

  it("updates no status: it reads no terminal and agent for it, also after agents change state", async () => {
    vi.useFakeTimers();
    try {
      const { observation, changeStates } = watchedObservation();
      const facade = createUiFacade(
        fakeHost(),
        Object.assign(fakeServices(fakeRuns([])), { observation }),
      );

      await facade.status.refresh();
      await facade.status.showFailure("No workspace is focused.");
      await facade.status.clearFailure();
      changeStates();
      await vi.advanceTimersByTimeAsync(1_000);

      expect(observation.terminals).not.toHaveBeenCalled();
      expect(observation.agents).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("with the capability status shows the run the status picks", async () => {
    const shown: StatusView[] = [];
    const host: ViewHost = {
      ...fakeHost(),
      status: { show: async (view) => void shown.push(view) },
    };
    const facade = createUiFacade(host, fakeServices(fakeRuns([])));

    await facade.status.refresh();
    await facade.status.showFailure("No workspace is focused.");

    expect(await facade.answer(requests.hostCapabilities, {})).toEqual({
      navigation: false,
      status: true,
    } satisfies HostCapabilities);
    expect(shown).toEqual([
      { kind: "run", run: null },
      { kind: "failure", message: "No workspace is focused." },
    ]);
  });
});
