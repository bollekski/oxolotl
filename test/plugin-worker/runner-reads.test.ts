import { describe, expect, it } from "vitest";
import {
  createRunnerCache,
  OPEN_COORDINATOR_MS,
} from "../../src/host/plugin-worker/runner-reads.ts";
import {
  type Runner,
  RunnerError,
  type RunTask,
} from "../../src/logic/runner.contract/index.ts";

// The worker's memory of runner reads, against a runner that counts its calls.
const task: RunTask = {
  taskId: "task_1",
  title: "010-ready build",
  state: "open",
  worker: null,
};

function countingRunner() {
  const closed = new Set<string>();
  const asked = { coordinator: 0, tasks: 0 };
  const failures: Error[] = [];
  const runner = {
    async coordinatorClosed(handle: string) {
      asked.coordinator += 1;
      return closed.has(handle);
    },
    async tasksOf() {
      asked.tasks += 1;
      const failure = failures.shift();
      if (failure !== undefined) throw failure;
      return [task];
    },
  } as unknown as Runner;
  return { closed, asked, failures, runnerOf: () => runner };
}

function cacheOver(runner: ReturnType<typeof countingRunner>) {
  let clock = 0;
  const cache = createRunnerCache(runner.runnerOf, () => clock);
  return {
    reads: cache.readsOf("/projects/a"),
    agentsChanged: cache.agentsChanged,
    pass: (ms: number) => {
      clock += ms;
    },
  };
}

describe("the runner reads of the worker", () => {
  it("share one call among concurrent and later reads of the same run and coordinator", async () => {
    const runner = countingRunner();
    const { reads } = cacheOver(runner);

    await Promise.all([
      reads.tasksOf("run_1"),
      reads.tasksOf("run_1"),
      reads.coordinatorClosed("term_1"),
      reads.coordinatorClosed("term_1"),
    ]);
    await reads.tasksOf("run_1");

    expect(runner.asked).toEqual({ coordinator: 1, tasks: 1 });
  });

  it("ask the runner again after an agent changed state, except for a closed coordinator", async () => {
    const runner = countingRunner();
    runner.closed.add("term_closed");
    const { reads, agentsChanged } = cacheOver(runner);
    const readAll = () =>
      Promise.all([
        reads.tasksOf("run_1"),
        reads.coordinatorClosed("term_open"),
        reads.coordinatorClosed("term_closed"),
      ]);
    await readAll();

    agentsChanged();
    await readAll();

    expect(runner.asked).toEqual({ coordinator: 3, tasks: 2 });
  });

  it("ask an open coordinator again once its answer is as old as the limit", async () => {
    const runner = countingRunner();
    const { reads, pass } = cacheOver(runner);
    await reads.coordinatorClosed("term_1");
    pass(OPEN_COORDINATOR_MS - 1);
    expect(await reads.coordinatorClosed("term_1")).toBe(false);
    expect(runner.asked.coordinator).toBe(1);

    runner.closed.add("term_1");
    pass(1);
    expect(await reads.coordinatorClosed("term_1")).toBe(true);
    pass(OPEN_COORDINATOR_MS);
    expect(await reads.coordinatorClosed("term_1")).toBe(true);
    expect(runner.asked.coordinator).toBe(2);
  });

  it("confirm a run's tasks with one fresh read that concurrent callers share and later reads reuse", async () => {
    const runner = countingRunner();
    const { reads } = cacheOver(runner);
    await reads.tasksOf("run_1");

    await Promise.all([
      reads.confirmedTasksOf("run_1"),
      reads.confirmedTasksOf("run_1"),
    ]);
    await reads.tasksOf("run_1");

    expect(runner.asked.tasks).toBe(2);
  });

  it("forget a failed read, so the next one asks the runner", async () => {
    const runner = countingRunner();
    runner.failures.push(new RunnerError("down", "offline"));
    const { reads } = cacheOver(runner);

    await expect(reads.tasksOf("run_1")).rejects.toThrow("offline");
    expect(await reads.tasksOf("run_1")).toEqual([task]);
    expect(runner.asked.tasks).toBe(2);
  });
});
