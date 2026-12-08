import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createJsonRunStore } from "../../src/data/run-store.json/index.ts";
import { runCli } from "../../src/host/cli/main.ts";
import type { RunPlan } from "../../src/logic/runner.contract/index.ts";
import { createTaskGraph } from "../../src/logic/task-graph/index.ts";
import { FakeAgentSessions } from "./fake-agent-sessions.ts";

// The task graph's own rules beyond the run facade contract (runner-contract.ts): the run store
// across processes and the wait on the agent sessions of a runner that only supervises agents.

const run = promisify(execFile);

const plan: RunPlan = {
  items: ["release-1/010-a"],
  objective: "release-1/010-a: A",
  place: { kind: "worktree", base: "main" },
  tasks: [
    {
      key: "build",
      title: "release-1/010-a build",
      brief: "Build it.",
      deps: [],
    },
    {
      key: "verify",
      title: "release-1/010-a verify",
      brief: "Verify it.",
      deps: ["build"],
    },
  ],
};

let dir: string;
let sessions: FakeAgentSessions;
const graph = () =>
  createTaskGraph({ sessions, store: createJsonRunStore({ dir }) });

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "oxolotl-task-graph-"));
  sessions = new FakeAgentSessions();
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** A created run whose build task a worker took, as session_1. */
async function startedBuild() {
  const created = await graph().create(plan);
  const build = created.tasks[0]?.taskId as string;
  await graph().startWorker({
    runId: created.runId,
    taskId: build,
    agent: "codex",
    model: "m",
    effort: "high",
  });
  return { runId: created.runId, build, worker: "session_1" };
}

const wait = (runId: string, timeoutMs = 2000) =>
  graph().waitForWorkers(runId, timeoutMs);

describe("task graph", () => {
  it("starts the worker in the run's worktree with the task's brief and records its session", async () => {
    const { runId, build, worker } = await startedBuild();
    expect(sessions.launches).toEqual([
      {
        workspace: "/worktrees/release-1/010-a",
        agent: "codex",
        model: "m",
        effort: "high",
        prompt: "Build it.",
      },
    ]);
    await sessions.as(worker, () =>
      graph().finishTask({ outcome: "completed", summary: "s", result: "r" }),
    );
    expect(await graph().workerSessions(runId, [build, "task_2"])).toEqual(
      new Map([[build, { session: worker, brief: "Build it." }]]),
    );
  });

  it("answers the same ready tasks, states and sessions from a second process", async () => {
    const { runId, worker } = await startedBuild();
    await sessions.as(worker, () =>
      graph().finishTask({ outcome: "completed", summary: "s", result: "r" }),
    );
    const { stdout } = await run("node", [
      join(import.meta.dirname, "task-graph-process.ts"),
      dir,
      runId,
    ]);
    expect(JSON.parse(stdout)).toEqual({
      ready: [{ taskId: "task_2", title: "release-1/010-a verify" }],
      tasks: [
        {
          taskId: "task_1",
          title: "release-1/010-a build",
          state: "completed",
          worker: null,
        },
        {
          taskId: "task_2",
          title: "release-1/010-a verify",
          state: "open",
          worker: null,
        },
      ],
      sessions: { task_1: { session: "session_1", brief: "Build it." } },
    });
  });

  it("refuses to start a task that is not ready", async () => {
    const created = await graph().create(plan);
    await expect(
      graph().startWorker({
        runId: created.runId,
        taskId: "task_2",
        agent: null,
        model: null,
        effort: null,
      }),
    ).rejects.toMatchObject({ code: "task_not_ready" });
    expect(sessions.launches).toEqual([]);
  });

  it("allows only one coordinator command to dispatch the same task", async () => {
    const { runId } = await graph().create(plan);
    const start = () =>
      graph().startWorker({
        runId,
        taskId: "task_1",
        agent: null,
        model: null,
        effort: null,
      });
    const attempted = await Promise.allSettled([start(), start()]);

    expect(attempted).toEqual(
      expect.arrayContaining([
        { status: "fulfilled", value: undefined },
        {
          status: "rejected",
          reason: expect.objectContaining({ code: "task_not_ready" }),
        },
      ]),
    );
    expect(sessions.launches).toHaveLength(1);
    expect(await graph().workerSessions(runId, ["task_1"])).toEqual(
      new Map([["task_1", { session: "session_1", brief: "Build it." }]]),
    );
  });

  it("returns on a finished, failed, asking and blocked worker, each with its own kind in the JSON of oxo run wait", async () => {
    const created = await graph().create({
      ...plan,
      tasks: ["a", "b", "c", "d", "e"].map((key) => ({
        key,
        title: `release-1/010-a ${key}`,
        brief: key,
        deps: [],
      })),
    });
    for (const task of created.tasks) {
      await graph().startWorker({
        runId: created.runId,
        taskId: task.taskId,
        agent: null,
        model: null,
        effort: null,
      });
    }
    const asWorker = (n: number, act: () => Promise<unknown>) =>
      sessions.as(`session_${n}`, act);
    await asWorker(1, () =>
      graph().finishTask({
        outcome: "completed",
        summary: "Done",
        result: "All good.",
      }),
    );
    await asWorker(2, () =>
      graph().finishTask({
        outcome: "failed",
        summary: "No access",
        result: "Repo unreadable.",
      }),
    );
    await asWorker(3, () => graph().askCoordinator("Which base?"));
    sessions.endTurn("session_3", 1);
    sessions.block("session_4", 1, "trust this folder");
    sessions.endTurn("session_5", 1);
    const stdout = vi.spyOn(process.stdout, "write").mockReturnValue(true);
    let output: {
      schemaVersion: number;
      runId: string;
      events: { kind: string; taskId: string }[];
    };
    try {
      expect(
        await runCli(
          ["run", "wait", created.runId, "--json", "--timeout", "2"],
          graph,
        ),
      ).toBe(0);
      output = JSON.parse(
        stdout.mock.calls.map(([chunk]) => String(chunk)).join(""),
      );
    } finally {
      stdout.mockRestore();
    }
    expect(output.schemaVersion).toBe(1);
    expect(output.runId).toBe(created.runId);
    const { events } = output;
    expect(events.map(({ kind, taskId }) => [kind, taskId])).toEqual([
      ["finished", "task_1"],
      ["failed", "task_2"],
      ["asking", "task_3"],
      ["blocked", "task_4"],
      ["blocked", "task_5"],
    ]);
    expect(events.slice(2)).toEqual([
      {
        kind: "asking",
        taskId: "task_3",
        questionId: "question_1",
        question: "Which base?",
      },
      {
        kind: "blocked",
        taskId: "task_4",
        summary: "Worker asks the user",
        reason: "The session session_4 waits for the user: trust this folder",
      },
      {
        kind: "blocked",
        taskId: "task_5",
        summary: "Worker stopped without reporting",
        reason:
          "The session session_5 ended its turn without finishing the task task_5. Tell it to finish with oxo run complete or oxo run fail.",
      },
    ]);
    expect(await wait(created.runId, 50)).toEqual([]);
  });

  it("wakes on a worker's news while it waits", async () => {
    const { runId, worker } = await startedBuild();
    const waiting = wait(runId);
    await new Promise((resolve) => setTimeout(resolve, 20));
    sessions.block(worker, 1, "permission");
    expect(await waiting).toEqual([
      expect.objectContaining({ kind: "blocked", taskId: "task_1" }),
    ]);
  });

  it("hands the answer to the asking worker's session", async () => {
    const { runId, worker } = await startedBuild();
    const { questionId } = await sessions.as(worker, () =>
      graph().askCoordinator("Which base?"),
    );
    await graph().answerQuestion({ runId, questionId, answer: "main" });
    expect(sessions.prompts).toEqual([{ session: worker, text: "main" }]);
    await expect(
      graph().answerQuestion({ runId, questionId, answer: "again" }),
    ).rejects.toMatchObject({ code: "question_not_open" });
  });

  it("fails the task of a worker whose session ended without finishing it, naming the session", async () => {
    const { runId, worker } = await startedBuild();
    sessions.end(worker, "exit code 129");
    const reason =
      "The session session_1 ended without finishing the task task_1: exit code 129";
    expect(await wait(runId)).toEqual([
      {
        kind: "failed",
        taskId: "task_1",
        summary: "Worker session ended",
        result: reason,
      },
    ]);
    expect((await graph().tasksOf(runId))[0]?.state).toBe("failed");
    expect(await graph().readyTasks(runId)).toEqual([]);
  });

  it("loses no finished task when the runner drops its news while the coordinator waits", async () => {
    const { runId, worker } = await startedBuild();
    const waiting = wait(runId, 5000);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await sessions.as(worker, () =>
      graph().finishTask({
        outcome: "completed",
        summary: "Built it",
        result: "Done.",
      }),
    );
    sessions.dropNews(worker, { kind: "idle", turn: 1 });
    expect(await waiting).toEqual([
      {
        kind: "finished",
        taskId: "task_1",
        summary: "Built it",
        result: "Done.",
      },
    ]);
  });

  it("finds an ended session from a fresh read after dropped news", async () => {
    const { runId, worker } = await startedBuild();
    const waiting = wait(runId, 5000);
    await new Promise((resolve) => setTimeout(resolve, 20));
    sessions.dropNews(worker, { kind: "ended", reason: "killed" });
    expect(await waiting).toEqual([
      expect.objectContaining({ kind: "failed", taskId: "task_1" }),
    ]);
  });

  it("rechecks before the full timeout when a worker finishes before the wait subscribes", async () => {
    const { runId, worker } = await startedBuild();
    vi.spyOn(sessions, "waitForNews").mockImplementationOnce(
      async (_sessions, timeoutMs) => {
        expect(timeoutMs).toBeLessThanOrEqual(1000);
        await sessions.as(worker, () =>
          graph().finishTask({
            outcome: "completed",
            summary: "Built it",
            result: "Done.",
          }),
        );
      },
    );

    expect(await wait(runId, 5000)).toEqual([
      {
        kind: "finished",
        taskId: "task_1",
        summary: "Built it",
        result: "Done.",
      },
    ]);
  });
});
