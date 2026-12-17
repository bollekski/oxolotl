import { execFileSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import {
  createGitRunCheckouts,
  runBranchState,
} from "../../src/data/run-checkouts.git/index.ts";
import { WorkStoreError } from "../../src/data/work-store.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { orca } from "../../src/host/plugin-ui/binding/identity.ts";
import { pageView } from "../../src/host/plugin-ui/runs/model.ts";
import { textsFor } from "../../src/host/plugin-ui/texts/index.ts";
import {
  recordedRunsOf,
  unmetInRun,
} from "../../src/host/ui-composition/ui-services.ts";
import { createRunnerCache } from "../../src/host/ui-facade/runner-reads.ts";
import { handleRunRequests } from "../../src/host/ui-facade/runs-handlers.ts";
import type {
  ProjectServices,
  RunMerge,
  RunNowAnswer,
  RunsCheck,
  RunsList,
  RunsOffer,
  RunsPreview,
  RunsRead,
  RunsStarted,
} from "../../src/host/ui-facade.contract/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";
import type { HookAction } from "../../src/logic/pipeline.contract/index.ts";
import {
  RunnerError,
  type RunTask,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { cli } from "../cli/project.ts";
import { fakeOrcaHost } from "../fake-orca-host/index.ts";
import {
  type Recording,
  recording,
  removeRunProject,
  runProject,
  runsOf,
} from "../logic/run-project.ts";
import { untouched } from "../logic/run-stubs.ts";

const en = textsFor("en", orca);

// The Runs page and the page "Compose run" against the real Logic over a copy of
// test/fixtures/run, with a fake runner and fake run checkouts.
let project: string;
let kept: Recording;

beforeEach(async () => {
  project = await runProject();
  kept = recording(project);
  Object.assign(kept.agents, {
    modelsFor: async () => [{ id: "m-1", efforts: ["low"] }],
  });
});
afterEach(() => removeRunProject(project));

function worker(
  storage: Parameters<typeof fakeOrcaHost>[0] = {},
  actionsOf: ProjectServices["actionsOf"] = async () => [],
  readUnmet: ProjectServices["unmetInRun"] = unmetInRun,
) {
  const host = fakeOrcaHost(storage);
  const cache = createRunnerCache(() => kept.runner);
  handleRunRequests(host.views, {
    runSettings: { worktree: async () => false, saveWorktree: async () => {} },
    actionsOf,
    skills: { prepare: async () => ({ kind: "ready" }) },
    runsOf: async () => runsOf(project, kept),
    recordedRunsOf: (projectDir) =>
      recordedRunsOf({ runnerOf: () => kept.runner }, projectDir),
    runnerOf: () => kept.runner,
    agents: kept.agents,
    runnerReadsOf: cache.readsOf,
    runBranchState,
    unmetInRun: readUnmet,
    workOf: async (projectDir) =>
      createWork(
        createMarkdownWorkStore({
          projectDir,
          workDir: "reqs",
          checkouts: untouched.checkouts,
        }),
        createMarkdownDocumentStore({ projectDir }),
        () => "2026-11-25",
      ),
    pipelinesOf: (projectDir) =>
      createPipelines(createJsonProjectSettings({ projectDir })),
    unreadable: (error): error is Error => error instanceof WorkStoreError,
  });
  const ask = <Answer>(name: string, input: object = {}) =>
    host.request(name, { project, ...input }) as Promise<Answer>;
  return { host, ask };
}

const start = {
  items: ["010-ready", "050-bug"],
  pipeline: "default",
  worktree: true,
  parallel: false,
  max: null,
  only: {},
  setups: {},
  coordinator: null,
};

async function started(ask: ReturnType<typeof worker>["ask"], over = {}) {
  const answer = await ask<RunsStarted>("runs.start", { ...start, ...over });
  if (answer.kind !== "started") throw new Error(JSON.stringify(answer));
  return answer.runId;
}

async function listed(ask: ReturnType<typeof worker>["ask"]) {
  const answer = await ask<RunsList>("runs.list");
  if (answer.kind !== "runs") throw new Error(JSON.stringify(answer));
  return answer;
}

describe("runs.list", () => {
  it("lists runs without asking the runner for tasks or coordinator status", async () => {
    const runs = Array.from({ length: 6 }, (_, index) => {
      const runId = `run_${index}`;
      const coordinator = `term_${index}`;
      kept.runner.tasks.set(runId, []);
      kept.runner.closed.add(coordinator);
      return {
        runId,
        coordinator,
        items: ["010-ready"],
        pipeline: "default",
        worktree: true,
        started: "2026-11-25T09:00:00.000Z",
        merged: false,
      };
    });
    const { ask } = worker({ storage: { [`runs:${project}`]: runs } });
    const coordinator = vi.spyOn(kept.runner, "coordinatorClosed");
    const tasks = vi.spyOn(kept.runner, "tasksOf");

    expect((await listed(ask)).runs).toEqual(runs.toReversed());
    expect(coordinator).not.toHaveBeenCalled();
    expect(tasks).not.toHaveBeenCalled();
  });

  it("lists a run once with every item and its title", async () => {
    const { ask } = worker();
    const runId = await started(ask);

    const { runs, titles } = await listed(ask);

    expect(runs).toEqual([
      expect.objectContaining({
        runId,
        items: ["010-ready", "050-bug"],
        coordinator: "term_1",
        worktree: true,
      }),
    ]);
    expect(titles["010-ready"]).toBe("Ready story");
    expect(titles["050-bug"]).toBe("Bug after ready");
  });

  it("lists each run of a start that split independent items, and the start answers the first", async () => {
    const { ask } = worker();
    const runId = await started(ask, {
      items: ["010-ready", "todos/later"],
      parallel: true,
    });

    const { runs } = await listed(ask);

    expect(runId).toBe("run_1");
    expect(runs.map((run) => [run.runId, run.items])).toEqual([
      ["run_2", ["todos/later"]],
      ["run_1", ["010-ready"]],
    ]);
  });

  it("lists the ten newest runs, newest first", async () => {
    const entry = (n: number) => ({
      runId: `run_${n}`,
      items: ["010-ready"],
      pipeline: "default",
      worktree: true,
      coordinator: "term_1",
      started: "2026-11-25T09:00:00.000Z",
      merged: false,
    });
    const { ask } = worker({
      storage: {
        [`runs:${project}`]: Array.from({ length: 12 }, (_, n) => entry(n + 1)),
      },
    });

    const { runs } = await listed(ask);

    expect(runs).toHaveLength(10);
    expect(runs[0]?.runId).toBe("run_12");
    expect(runs.at(-1)?.runId).toBe("run_3");
  });

  it("keeps an older board run beyond the list limit and times the latest dispatch", async () => {
    const runs = Array.from({ length: 12 }, (_, i) => ({
      runId: `r${i}`,
      items: [i === 0 ? "older" : "new"],
      pipeline: "default",
      worktree: false,
      coordinator: "term",
      started: "2026-12-01T00:00:00Z",
      merged: false,
    }));
    kept.runner.tasks.set("r0", []);
    kept.runner.tasks.set("r11", [
      {
        taskId: "t",
        title: "new build",
        worker: "w",
        state: "open",
        dispatchId: "d",
      },
      {
        taskId: "finished",
        title: "new plan",
        worker: null,
        state: "completed",
        dispatchId: "earlier",
      },
    ]);
    const dispatchStartedAt = vi.fn(async () => 12345);
    Object.assign(kept.runner, { dispatchStartedAt });
    const { ask } = worker({ storage: { [`runs:${project}`]: runs } });
    expect(await ask("runs.board")).toMatchObject({
      kind: "runs",
      runs: [{ runId: "r11", starts: { t: 12345 } }, { runId: "r0" }],
    });
    expect(dispatchStartedAt.mock.calls).toEqual([["d"]]);
  });

  it("keeps the board readable when one run hides its start or its branch", async () => {
    execFileSync("git", ["init", "--quiet"], { cwd: project });
    const entry = (runId: string, worktree: boolean) => ({
      runId,
      items: [runId],
      pipeline: "default",
      worktree,
      coordinator: `term_${runId}`,
      started: "2026-12-01T00:00:00Z",
      merged: false,
    });
    const task = { taskId: "t", title: "timeless build" } as const;
    kept.runner.tasks.set("timeless", [
      { ...task, worker: "w", state: "open", dispatchId: "d" },
    ]);
    kept.runner.tasks.set("broken", [
      { ...task, worker: null, state: "completed" },
    ]);
    kept.runner.closed.add("term_broken");
    Object.assign(kept.runner, {
      dispatchStartedAt: () =>
        Promise.reject(new RunnerError("invalid-dispatch-start", "no start")),
    });
    const { ask } = worker(
      {
        storage: {
          [`runs:${project}`]: [
            entry("broken", true),
            entry("timeless", false),
          ],
        },
      },
      undefined,
      () => Promise.reject(new WorkStoreError("broken verdict")),
    );

    expect(await ask("runs.board")).toMatchObject({
      kind: "runs",
      runs: [
        { runId: "timeless", now: { kind: "known" }, starts: {} },
        {
          runId: "broken",
          now: { kind: "unreadable", cause: "broken verdict" },
        },
      ],
    });
  });

  it("shows the recorded runs of this checkout and runner once, also when no view started them", async () => {
    execFileSync("git", ["init", "--quiet"], { cwd: project });
    const checkouts = createGitRunCheckouts({ projectDir: project });
    const { ask } = worker();
    const runId = await started(ask, { items: ["010-ready"] });
    const [viewRun] = kept.checkouts.saved;
    if (viewRun === undefined) throw new Error("the start saved no record");
    const recorded = (id: string, runner = "fake") => ({
      ...viewRun,
      runId: id,
      coordinator: `term_${id}`,
      branches: null,
      start: {
        runner,
        items: ["050-bug"],
        pipeline: "quick",
        started: "2026-01-01T00:00:00.000Z",
      },
    });
    const { start: _, ...older } = recorded("older");
    await checkouts.record(viewRun);
    await checkouts.record(recorded("terminal"));
    await checkouts.record(recorded("foreign", "other"));
    await checkouts.record({ ...recorded("elsewhere"), checkout: "/other" });
    await checkouts.record(older);
    kept.runner.tasks.set("terminal", []);

    const fromTerminal = {
      runId: "terminal",
      items: ["050-bug"],
      pipeline: "quick",
      worktree: false,
      coordinator: "term_terminal",
      started: "2026-01-01T00:00:00.000Z",
    };
    expect(await ask("runs.board")).toMatchObject({
      kind: "runs",
      runs: [{ runId }, { ...fromTerminal, now: { kind: "known" } }],
    });
    expect((await listed(ask)).runs).toMatchObject([{ runId }, fromTerminal]);
  });

  it("says that the index is no list of runs, naming its key", async () => {
    const { ask } = worker({ storage: { [`runs:${project}`]: "broken" } });
    expect(await ask<RunsList>("runs.list")).toEqual({
      kind: "error",
      cause: expect.stringContaining(`runs:${project}`),
    });
  });
});

it("reads points of the requested run without a live runner", async () => {
  const { ask } = worker();
  const point = {
    kind: "choice" as const,
    item: "010-ready",
    step: "build",
    run: "run_1",
    text: "Keep logs",
    reason: "Audit",
  };
  kept.checkouts.pointsOf = async (id) => (id === "run_1" ? [point] : []);
  expect(await ask("runs.points", { runId: "run_1" })).toEqual({
    kind: "points",
    points: [point],
  });
});

it("reads the hook actions of the requested run and reports a failed read as its error", async () => {
  const action: HookAction = {
    event: {
      event: "run.started",
      run: "run_1",
      branch: "run",
      base: "main",
      merge: "human",
      commit: "c0ffee1",
    },
    action: { command: "./announce.sh" },
    status: "succeeded",
  };
  const { ask } = worker({}, async (dir, runId) => {
    if (dir === project && runId === "run_1") return [action];
    throw new WorkStoreError("Cannot read action.json");
  });
  expect(await ask("runs.actions", { runId: "run_1" })).toEqual({
    kind: "actions",
    actions: [action],
  });
  expect(await ask("runs.actions", { runId: "run_2" })).toEqual({
    kind: "error",
    cause: "Cannot read action.json",
  });
});

describe("runs.now", () => {
  it.each(["failed", "open"] as const)(
    "keeps final tasks with a %s task once and serves them after a restart",
    async (state) => {
      const { ask, host } = worker();
      const runId = await started(ask);
      const finalTasks = (await kept.runner.tasksOf(runId)).map<RunTask>(
        (task, index) => ({
          ...task,
          state: index === 0 ? "completed" : state,
        }),
      );
      kept.runner.tasks.set(runId, finalTasks);
      kept.runner.closed.add("term_1");
      const write = vi.spyOn(host.orca.storage, "set");
      const expected = {
        kind: "known",
        coordinatorClosed: true,
        tasks: finalTasks,
      };

      const answers = await Promise.all([
        ask<RunNowAnswer>("runs.now", { runId }),
        ask<RunNowAnswer>("runs.now", { runId }),
      ]);

      expect(answers).toEqual([expected, expected]);
      expect(write).toHaveBeenCalledExactlyOnceWith(`runs:${project}`, [
        expect.objectContaining({ runId, finalTasks }),
      ]);
      kept.runner.tasks.delete(runId);
      const tasks = vi.spyOn(kept.runner, "tasksOf");
      const coordinator = vi.spyOn(kept.runner, "coordinatorClosed");
      const restarted = worker({ storage: Object.fromEntries(host.storage) });
      expect(await restarted.ask<RunNowAnswer>("runs.now", { runId })).toEqual(
        expected,
      );
      expect(tasks).not.toHaveBeenCalled();
      expect(coordinator).not.toHaveBeenCalled();
    },
  );

  it.each([
    {
      coordinatorClosed: false,
      state: "completed",
      worker: null,
      active: "the coordinator is open",
    },
    {
      coordinatorClosed: true,
      state: "open",
      worker: "term_worker",
      active: "a worker holds a task",
    },
  ] as const)(
    "reads an old entry without recording final tasks while $active",
    async ({ coordinatorClosed, state, worker: taskWorker }) => {
      const runId = "run_legacy";
      const coordinator = "term_legacy";
      const tasks = [
        {
          taskId: "task_1",
          title: "010-ready build",
          state,
          worker: taskWorker,
        },
      ];
      kept.runner.tasks.set(runId, tasks);
      if (coordinatorClosed) kept.runner.closed.add(coordinator);
      const { ask, host } = worker({
        storage: {
          [`runs:${project}`]: [
            {
              runId,
              coordinator,
              items: ["010-ready"],
              pipeline: "default",
              worktree: true,
              started: "2026-11-25T09:00:00.000Z",
              merged: false,
            },
          ],
        },
      });
      const write = vi.spyOn(host.orca.storage, "set");

      expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual({
        kind: "known",
        coordinatorClosed,
        tasks,
      });
      expect(write).not.toHaveBeenCalled();
    },
  );

  it("shows a run merged outside the panel without a merge action", async () => {
    const item = "010-ready";
    const runDir = join(project, "worktree");
    const pipeline = join(project, ".oxolotl/pipelines/default.json");
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
    const oxo = (...args: string[]) =>
      execFileSync(process.execPath, [cli, ...args], { cwd: runDir });

    await rm(runDir, { recursive: true });
    await writeFile(
      pipeline,
      JSON.stringify({
        ...JSON.parse(await readFile(pipeline, "utf8")),
        merge: "auto",
      }),
    );
    git("init", "--quiet", "-b", "main");
    git("config", "user.name", "Test");
    git("config", "user.email", "test@example.com");
    git("add", ".");
    git("commit", "--quiet", "-m", "Fixture");
    git("worktree", "add", "--quiet", "-b", "run/x", runDir);
    Object.assign(
      kept.checkouts,
      createGitRunCheckouts({ projectDir: project }),
    );

    const { ask } = worker();
    const runId = await started(ask, { items: [item] });
    oxo("criterion", item, "1", "--evidence", "Checked in the run");
    oxo("built", item);
    oxo("changes", item, "--by", "test");
    git("-C", runDir, "commit", "--quiet", "-am", "Request changes");
    expect(await unmetInRun(project, runId, [item])).toEqual(["010-ready"]);
    oxo("built", item);
    oxo("verified", item, "--by", "test");
    git("-C", runDir, "commit", "--quiet", "-am", "Record the verdict");
    git("commit", "--quiet", "--allow-empty", "-m", "Advance the base");
    const tasks = await kept.runner.tasksOf(runId);
    kept.runner.tasks.set(
      runId,
      tasks.map((task) => ({ ...task, state: "completed" })),
    );
    const list = await listed(ask);
    kept.runner.closed.add("term_1");
    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual({
      kind: "known",
      coordinatorClosed: true,
      tasks: tasks.map((task) => ({ ...task, state: "completed" })),
    });

    expect(await ask("runs.board")).toMatchObject({
      runs: [{ runId, unmet: [] }],
    });
    const run = runsOf(runDir, {
      runner: kept.runner,
      checkouts: {
        ...kept.checkouts,
        ...createGitRunCheckouts({ projectDir: runDir }),
      },
    });
    expect(await run.advance(item, "default")).toMatchObject({
      outcome: "done",
    });
    git("merge-base", "--is-ancestor", "run/x", "main");
    const runnerTasks = vi.spyOn(kept.runner, "tasksOf");

    const status = await ask<RunNowAnswer>("runs.now", { runId });
    if (status.kind === "no-workspace") throw new Error(JSON.stringify(status));
    const view = pageView(list, en, new Map([[runId, status]]));
    expect(view).toMatchObject({
      kind: "runs",
      rows: [{ state: "merged", detail: { merge: null } }],
    });
    expect(runnerTasks).not.toHaveBeenCalled();

    git("worktree", "remove", "--force", runDir);
    git("branch", "-D", "run/x");
    const deleted = await ask<RunNowAnswer>("runs.now", { runId });
    expect(deleted).toMatchObject({ kind: "known", branchGone: true });
    if (deleted.kind === "no-workspace")
      throw new Error(JSON.stringify(deleted));
    expect(pageView(list, en, new Map([[runId, deleted]]))).toMatchObject({
      rows: [{ state: "finished", detail: { merge: null } }],
    });
  });

  it("asks for the coordinator and the tasks of a running run at once", async () => {
    const { ask } = worker();
    const runId = await started(ask);
    let answerCoordinator = (_closed: boolean) => {};
    vi.spyOn(kept.runner, "coordinatorClosed").mockReturnValueOnce(
      new Promise((resolve) => {
        answerCoordinator = resolve;
      }),
    );
    const tasks = vi.spyOn(kept.runner, "tasksOf");

    const answer = ask<RunNowAnswer>("runs.now", { runId });
    await vi.waitFor(() => expect(tasks).toHaveBeenCalledOnce());
    answerCoordinator(false);

    expect(await answer).toMatchObject({
      kind: "known",
      coordinatorClosed: false,
    });
    expect(tasks).toHaveBeenCalledOnce();
  });

  it("does not keep final tasks when the confirming read finds a dispatched task", async () => {
    const { ask, host } = worker();
    const runId = await started(ask);
    const done = (await kept.runner.tasksOf(runId)).map<RunTask>((task) => ({
      ...task,
      state: "completed",
    }));
    const added: RunTask = {
      taskId: "task_late",
      title: "010-ready fix",
      state: "open",
      worker: "term_worker",
    };
    kept.runner.closed.add("term_1");
    vi.spyOn(kept.runner, "tasksOf")
      .mockResolvedValueOnce(done)
      .mockResolvedValueOnce([...done, added]);
    const write = vi.spyOn(host.orca.storage, "set");

    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual({
      kind: "known",
      coordinatorClosed: true,
      tasks: [...done, added],
    });
    expect(write).not.toHaveBeenCalled();
  });

  it("reads just the requested run and remembers its tasks and closed coordinator", async () => {
    const { ask } = worker();
    await started(ask);
    const runId = await started(ask, { items: ["debt/shortcut"] });
    kept.runner.closed.add("term_2");
    const dispatched = (await kept.runner.tasksOf(runId)).map((task) => ({
      ...task,
      worker: "term_worker",
    }));
    kept.runner.tasks.set(runId, dispatched);
    const coordinator = vi.spyOn(kept.runner, "coordinatorClosed");
    const tasks = vi.spyOn(kept.runner, "tasksOf");
    const expected = {
      kind: "known",
      coordinatorClosed: true,
      tasks: dispatched,
    };
    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual(expected);
    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual(expected);
    expect(tasks.mock.calls).toEqual([[runId]]);
    expect(coordinator.mock.calls).toEqual([["term_2"]]);
  });

  it("names an unreadable run and retries its open coordinator on the next request", async () => {
    const { ask } = worker();
    const runId = await started(ask);
    const coordinator = vi.spyOn(kept.runner, "coordinatorClosed");
    coordinator.mockRejectedValueOnce(new RunnerError("down", "offline"));

    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual({
      kind: "unreadable",
      cause: "offline",
    });
    expect(await ask<RunNowAnswer>("runs.now", { runId })).toMatchObject({
      kind: "known",
      coordinatorClosed: false,
    });
    expect(coordinator.mock.calls).toEqual([["term_1"], ["term_1"]]);
  });

  it("answers unknown for a run missing from the index or the runner", async () => {
    const { ask } = worker();
    const runId = await started(ask);
    const tasks = vi.spyOn(kept.runner, "tasksOf");
    expect(await ask<RunNowAnswer>("runs.now", { runId: "absent" })).toEqual({
      kind: "unknown",
    });
    expect(tasks).not.toHaveBeenCalled();

    kept.runner.tasks.delete(runId);
    expect(await ask<RunNowAnswer>("runs.now", { runId })).toEqual({
      kind: "unknown",
    });
    expect(tasks.mock.calls).toEqual([[runId]]);
  });

  it("keeps a broken index distinct from an unknown run", async () => {
    const { ask } = worker({ storage: { [`runs:${project}`]: "broken" } });
    expect(await ask<RunNowAnswer>("runs.now", { runId: "run_1" })).toEqual({
      kind: "unreadable",
      cause: expect.stringContaining(`runs:${project}`),
    });
  });
});

describe("runs.merge", () => {
  it("merges a finished run and notes it in the index", async () => {
    const { ask } = worker();
    const runId = await started(ask);
    kept.runner.closed.add("term_1");

    expect(await ask<RunMerge>("runs.merge", { runId })).toEqual({
      kind: "merged",
      branch: "run/x",
      base: "main",
    });
    expect((await listed(ask)).runs[0]?.merged).toBe(true);
  });

  it("passes a refusal on word for word and keeps the run unmerged", async () => {
    const { ask } = worker();
    const runId = await started(ask);

    expect(await ask<RunMerge>("runs.merge", { runId })).toEqual({
      kind: "refused",
      cause: expect.stringContaining(`The run ${runId} still works on`),
    });
    expect((await listed(ask)).runs[0]?.merged).toBe(false);
  });
});

describe("runs.start on a built item", () => {
  it("starts a run without the build step and keeps it in the index", async () => {
    const { host, ask } = worker();

    const runId = await started(ask, {
      items: ["060-built"],
      worktree: false,
      only: { build: [] },
    });

    expect(kept.runner.plans[0]?.tasks.map((task) => task.title)).toEqual([
      "060-built verify",
    ]);
    expect(host.storage.get(`runs:${project}`)).toMatchObject([
      { runId, items: ["060-built"], worktree: false },
    ]);
  });
});

describe("runs.offer", () => {
  it("offers open stories and bugs, open todos, open debts and the pipelines", async () => {
    const { ask } = worker();
    const answer = await ask<RunsOffer>("runs.offer");
    if (answer.kind !== "offer") throw new Error(JSON.stringify(answer));
    expect(answer.worktree).toBe(false);

    expect(answer.pipelines).toEqual(["default"]);
    expect(answer.items.map((item) => [item.id, item.blocked])).toEqual([
      ["010-ready", false],
      ["020-blocked", true],
      ["050-bug", true],
      ["todos/later", false],
      ["debt/shortcut", false],
    ]);
  });
});

const agentSetup = { agent: "agent-a", model: null, effort: null };

describe("runs.preview", () => {
  const selection = {
    items: ["010-ready", "todos/later", "050-bug", "debt/shortcut"],
    worktree: true,
    parallel: true,
    max: 3,
  };

  it.each([
    [
      "items that wait for each other in one run beside the others, up to the limit",
      {},
      [
        {
          items: ["010-ready", "050-bug"],
          place: { kind: "worktree", branch: "run/010-ready" },
        },
        {
          items: ["todos/later"],
          place: { kind: "worktree", branch: "run/todos/later" },
        },
      ],
    ],
    [
      "one run in the order of the selection without parallel",
      { parallel: false, max: null },
      [
        {
          items: ["010-ready", "todos/later", "050-bug", "debt/shortcut"],
          place: { kind: "worktree", branch: "run/010-ready" },
        },
      ],
    ],
    [
      "one run in this checkout without a worktree",
      { worktree: false, parallel: false },
      [
        {
          items: ["010-ready", "todos/later", "050-bug"],
          place: { kind: "checkout", branch: "main" },
        },
      ],
    ],
  ])("names the runs that start: %s", async (_, over, runs) => {
    const { ask } = worker();
    const asked = { ...selection, ...over };

    expect(await ask<RunsPreview>("runs.preview", asked)).toEqual({
      kind: "preview",
      runs,
    });
    expect(kept.calls).toEqual([]);

    await started(ask, asked);
    expect(
      kept.runner.plans.map(({ items, place }) => [items, place.kind]),
    ).toEqual(runs.map(({ items, place }) => [items, place.kind]));
  });
});

describe("runs.check", () => {
  const check = async (items: string[], pipeline = "default") => {
    const answer = await worker().ask<RunsCheck>("runs.check", {
      items,
      pipeline,
    });
    if (answer.kind !== "checks") throw new Error(JSON.stringify(answer));
    return answer;
  };

  it("accepts a story blocked only by items listed before it", async () => {
    const { items, pipeline } = await check(["010-ready", "050-bug"]);
    expect(items.map((item) => item.obstacle)).toEqual([null, null]);
    expect(pipeline).toEqual({
      kind: "ok",
      steps: [
        { id: "build", kind: "build", first: true, ...agentSetup },
        { id: "verify", kind: "verify", first: false, ...agentSetup },
      ],
      fix: { id: "fix", ...agentSetup },
    });
  });

  it("names why an id cannot run at its place", async () => {
    const { items } = await check([
      "050-bug",
      "040-verified",
      "todos/finished",
      "debt/paid",
    ]);
    expect(items.map((item) => item.obstacle)).toEqual([
      { kind: "blocked", by: ["010-ready"] },
      { kind: "delivery", delivery: "verified" },
      { kind: "closed" },
      { kind: "closed" },
    ]);
  });

  it("says that a pipeline is unknown", async () => {
    const { pipeline } = await check(["010-ready"], "fast");
    expect(pipeline).toEqual({
      kind: "error",
      cause: expect.stringContaining('No pipeline "fast"'),
    });
  });
});

describe("runs.read", () => {
  it("gives the text below an entry's title", async () => {
    const { ask } = worker();
    expect(await ask<RunsRead>("runs.read", { id: "debt/shortcut" })).toEqual({
      kind: "text",
      text: "It costs time.",
    });
  });

  it("says why there is no text", async () => {
    const { ask } = worker();
    expect(await ask<RunsRead>("runs.read", { id: "nope" })).toEqual({
      kind: "error",
      cause: expect.stringContaining("No work item or debt has the id nope"),
    });
  });
});
