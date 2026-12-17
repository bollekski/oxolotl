import { describe, expect, it } from "vitest";
import { handleRunRequests } from "../../src/host/ui-facade/runs-handlers.ts";
import type { RunsStarted } from "../../src/host/ui-facade.contract/index.ts";
import type { Workspace } from "../../src/host/workspaces.contract/index.ts";
import {
  PipelineError,
  type Runs,
  type StartedRun,
} from "../../src/logic/pipeline.contract/index.ts";
import { RunnerError } from "../../src/logic/runner.contract/index.ts";
import {
  type FakeOrcaHost,
  type FakeOrcaHostOptions,
  fakeOrcaHost,
} from "../fake-orca-host/index.ts";
import { slashSkills } from "../logic/run-stubs.ts";

const project = "/home/user/project";
const story = "release-1/030-map/060-run-start";

/** A stand-in for the Runs contract that `run start` of the CLI uses: it records every start. */
function fakeRuns(start: (story: string) => Promise<StartedRun>) {
  const starts: { projectDir: string; story: string; pipeline: string }[] = [];
  const runsOf = async (projectDir: string): Promise<Runs> => ({
    start: async ({ items: [id], pipeline }) => {
      if (id === undefined) throw new Error("start got no item");
      starts.push({ projectDir, story: id, pipeline });
      return [await start(id)];
    },
    preview: () => Promise.reject(new Error("these tests preview no run")),
    merge: () => Promise.reject(new Error("these tests merge no run")),
    advance: () => Promise.reject(new Error("these tests advance no run")),
    defer: () => Promise.reject(new Error("these tests defer no run")),
    finish: () => Promise.reject(new Error("these tests finish no run")),
    pointsOf: async () => [],
    recordPoint: async () => {
      throw new Error("Unexpected point");
    },
    atWork: () => Promise.reject(new Error("the start reads no tasks at work")),
  });
  return { starts, runsOf };
}

function startedRun(id: string, runId: string): StartedRun {
  return {
    story: id,
    stories: [id],
    pipeline: "default",
    runId,
    worktree: { path: `/worktrees/${runId}`, branch: `run/${id}` },
    tasks: [],
    coordinator: { handle: "term_1" },
  };
}

/** The entry the worker's index keeps of a run it started. */
function indexed(id: string, runId: string) {
  return {
    runId,
    items: [id],
    pipeline: "default",
    worktree: true,
    coordinator: "term_1",
    started: expect.any(String),
    merged: false,
  };
}

function workerWith(
  runs: ReturnType<typeof fakeRuns>,
  options: FakeOrcaHostOptions = {},
) {
  const host = fakeOrcaHost(options);
  handle(host, runs);
  return host;
}

function handle(host: FakeOrcaHost, runs: ReturnType<typeof fakeRuns>) {
  handleRunRequests(host.views, {
    runSettings: { worktree: async () => false, saveWorktree: async () => {} },
    actionsOf: async () => [],
    skills: { prepare: async () => ({ kind: "ready" }) },
    runsOf: runs.runsOf,
    recordedRunsOf: async () => [],
    unmetInRun: async () => [],
    isRunBranchMerged: () =>
      Promise.reject(new Error("a start reads no merge status")),
    runnerOf: () => {
      throw new Error("a start asks the runner through Runs alone");
    },
    agents: slashSkills(),
    runnerReadsOf: () => {
      throw new Error("a start asks the runner through Runs alone");
    },
    workOf: () => Promise.reject(new Error("a start reads no work here")),
    pipelinesOf: () => {
      throw new Error("a start reads no pipelines here");
    },
    unreadable: (_error: unknown): _error is Error => false,
  });
}

/** The request of the dialog "Start" for a run over one item. */
const over = (project: string | null, story: string) => ({
  project,
  items: [story],
  pipeline: "default",
  worktree: true,
  parallel: false,
  max: null,
  only: {},
  setups: {},
  coordinator: null,
});

const workspace: Workspace = {
  id: "ws-1",
  path: project,
  name: "project",
  branch: "main",
};

describe("runs.start", () => {
  it("starts the story's run along the default pipeline and keeps its id in Orca's storage", async () => {
    const runs = fakeRuns(async (id) => startedRun(id, "run-1"));
    const host = workerWith(runs);

    const answer = (await host.request(
      "runs.start",
      over(project, story),
    )) as RunsStarted;

    expect(answer).toEqual({ kind: "started", runId: "run-1" });
    expect(runs.starts).toEqual([
      { projectDir: project, story, pipeline: "default" },
    ]);
    expect(host.storage.get(`runs:${project}`)).toEqual([
      indexed(story, "run-1"),
    ]);
  });

  it("adds every further run to the index, which outlives a restarted worker", async () => {
    let count = 0;
    const runs = fakeRuns(async (id) => startedRun(id, `run-${++count}`));
    const host = workerWith(runs);
    await host.request("runs.start", over(project, story));

    const restarted = host.restart();
    handle(restarted, runs);
    await restarted.request("runs.start", over(project, "other/010-a"));

    expect(restarted.storage.get(`runs:${project}`)).toEqual([
      indexed(story, "run-1"),
      indexed("other/010-a", "run-2"),
    ]);
  });

  it("starts the run in the focused workspace's project without a marker folder", async () => {
    const runs = fakeRuns(async (id) => startedRun(id, "run-1"));
    const host = workerWith(runs, {
      workspaces: [workspace],
      focused: { workspaceId: "ws-1", branch: "main", displayName: "project" },
    });

    await host.request("runs.start", over(null, story));

    expect(runs.starts[0]?.projectDir).toBe(project);
  });

  it("says why the project refused the run and keeps nothing", async () => {
    const runs = fakeRuns(async () => {
      throw new PipelineError(
        `${story} is not in the frontier: it is built. Start a run of a story or bug that next lists.`,
      );
    });
    const host = workerWith(runs);

    expect(await host.request("runs.start", over(project, story))).toEqual({
      kind: "refused",
      cause: `${story} is not in the frontier: it is built. Start a run of a story or bug that next lists.`,
    });
    expect(host.storage.has(`runs:${project}`)).toBe(false);
  });

  it("names the runner's code and message when the runner refused", async () => {
    const runs = fakeRuns(async () => {
      throw new RunnerError(
        "consent_required",
        "this version of oxolotl is not approved yet",
      );
    });
    const host = workerWith(runs);

    expect(await host.request("runs.start", over(project, story))).toEqual({
      kind: "runner-failed",
      code: "consent_required",
      cause: "this version of oxolotl is not approved yet",
    });
    expect(host.storage.has(`runs:${project}`)).toBe(false);
  });

  it("says that no workspace is focused", async () => {
    const runs = fakeRuns(async (id) => startedRun(id, "run-1"));
    const host = workerWith(runs, { focused: null });

    expect(await host.request("runs.start", over(null, story))).toEqual({
      kind: "no-workspace",
      problem: { problem: "none-focused" },
    });
    expect(runs.starts).toEqual([]);
  });

  it("starts the index anew over an unusable one and logs what it dropped", async () => {
    const runs = fakeRuns(async (id) => startedRun(id, "run-1"));
    const host = workerWith(runs, {
      storage: { [`runs:${project}`]: { broken: true } },
    });

    await host.request("runs.start", over(project, story));

    expect(host.storage.get(`runs:${project}`)).toEqual([
      indexed(story, "run-1"),
    ]);
    expect(host.logs.join("\n")).toContain('{"broken":true}');
  });

  it("answers started when the storage refuses the index, and logs the lost run", async () => {
    const runs = fakeRuns(async (id) => startedRun(id, "run-1"));
    const host = workerWith(runs, {
      refusals: {
        "storage.set": { code: "quota_exceeded", message: "storage is full" },
      },
    });

    expect(await host.request("runs.start", over(project, story))).toEqual({
      kind: "started",
      runId: "run-1",
    });
    expect(host.logs.join("\n")).toContain("run-1");
    expect(host.logs.join("\n")).toContain("storage is full");
  });

  it("refuses a request without items", async () => {
    const host = workerWith(fakeRuns(async (id) => startedRun(id, "run-1")));

    await expect(host.request("runs.start", { project })).rejects.toThrow(
      "runs.start needs",
    );
  });
});
