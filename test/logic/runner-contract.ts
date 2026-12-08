import { describe, expect, it } from "vitest";
import type {
  RunFacade,
  RunPlan,
} from "../../src/logic/runner.contract/index.ts";

// The contract test suite of the run facade (story exchangeable-runner/060): every runner, with a
// task graph of its own or the shared one, shows the same task semantics.

export type RunnerSubject = {
  runner: RunFacade;
  /** Runs `act` inside the agent session, as `oxo` runs in a coordinator's or worker's session. */
  inSession<T>(session: string, act: () => Promise<T>): Promise<T>;
  /** The session the subject's coordinator runs in. */
  coordinator: string;
};

const plan: RunPlan = {
  items: ["release-1/010-a"],
  objective: "release-1/010-a: A",
  place: { kind: "checkout", path: "/repo", branch: "main" },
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

export function runnerContract(
  name: string,
  makeSubject: () => Promise<RunnerSubject>,
): void {
  describe(`run facade contract: ${name}`, () => {
    async function started(subject: RunnerSubject) {
      const { runner, coordinator } = subject;
      const run = await runner.create(plan);
      const [build, verify] = run.tasks.map((task) => task.taskId) as [
        string,
        string,
      ];
      await subject.inSession(coordinator, () =>
        runner.startWorker({
          runId: run.runId,
          taskId: build,
          agent: null,
          model: null,
          effort: null,
        }),
      );
      const worker = (await runner.tasksOf(run.runId)).find(
        (task) => task.taskId === build,
      )?.worker;
      if (typeof worker !== "string")
        throw new Error("the started task names no worker");
      return { runId: run.runId, build, verify, worker };
    }

    async function finished(
      subject: RunnerSubject,
      outcome: "completed" | "failed",
    ) {
      const run = await started(subject);
      const finish = await subject.inSession(run.worker, () =>
        subject.runner.finishTask({
          outcome,
          summary: "Built it",
          result: "Built and committed.",
        }),
      );
      expect(finish).toEqual({ runId: run.runId, taskId: run.build });
      return run;
    }

    it("creates the run with its tasks in the plan's order, all open", async () => {
      const { runner } = await makeSubject();
      const run = await runner.create(plan);
      expect(run.tasks.map((task) => task.key)).toEqual(["build", "verify"]);
      expect(await runner.tasksOf(run.runId)).toEqual([
        {
          taskId: run.tasks[0]?.taskId,
          title: "release-1/010-a build",
          state: "open",
          worker: null,
        },
        {
          taskId: run.tasks[1]?.taskId,
          title: "release-1/010-a verify",
          state: "open",
          worker: null,
        },
      ]);
      expect(await runner.runOf("release-1/010-a")).toMatchObject({
        runId: run.runId,
      });
    });

    it("lists as ready only the tasks whose deps completed", async () => {
      const { runner } = await makeSubject();
      const run = await runner.create(plan);
      expect(await runner.readyTasks(run.runId)).toEqual([
        { taskId: run.tasks[0]?.taskId, title: "release-1/010-a build" },
      ]);
    });

    it("takes a started task out of the ready ones and names its worker", async () => {
      const subject = await makeSubject();
      const { runId, build } = await started(subject);
      expect(await subject.runner.readyTasks(runId)).toEqual([]);
      expect(await subject.runner.tasksOf(runId)).toContainEqual(
        expect.objectContaining({
          taskId: build,
          state: "open",
          worker: expect.any(String),
        }),
      );
    });

    it("completes the worker's task and makes its dependent ready", async () => {
      const subject = await makeSubject();
      const { runId, build, verify } = await finished(subject, "completed");
      expect(await subject.runner.tasksOf(runId)).toContainEqual({
        taskId: build,
        title: "release-1/010-a build",
        state: "completed",
        worker: null,
      });
      expect(await subject.runner.readyTasks(runId)).toEqual([
        { taskId: verify, title: "release-1/010-a verify" },
      ]);
    });

    it("fails the worker's task and keeps its dependent pending", async () => {
      const subject = await makeSubject();
      const { runId, build, verify } = await finished(subject, "failed");
      const tasks = await subject.runner.tasksOf(runId);
      expect(tasks.map((task) => [task.taskId, task.state])).toEqual([
        [build, "failed"],
        [verify, "open"],
      ]);
      expect(await subject.runner.readyTasks(runId)).toEqual([]);
    });

    it("adds tasks to the run, deps among them, and lists the ready ones", async () => {
      const subject = await makeSubject();
      const { runId, verify } = await finished(subject, "completed");
      const added = await subject.inSession(subject.coordinator, () =>
        subject.runner.addTasks(runId, [
          {
            key: "fix",
            title: "release-1/010-a fix-1",
            brief: "Fix it.",
            deps: [],
          },
          {
            key: "reverify",
            title: "release-1/010-a verify-2",
            brief: "Verify again.",
            deps: ["fix"],
          },
        ]),
      );
      expect(added.map((task) => task.key)).toEqual(["fix", "reverify"]);
      expect(await subject.runner.readyTasks(runId)).toEqual([
        { taskId: verify, title: "release-1/010-a verify" },
        { taskId: added[0]?.taskId, title: "release-1/010-a fix-1" },
      ]);
    });

    it.each([
      ["completed", "finished"],
      ["failed", "failed"],
    ] as const)(
      "answers a %s task once to the waiting coordinator, as %s",
      async (outcome, kind) => {
        const subject = await makeSubject();
        const { runId, build } = await finished(subject, outcome);
        const wait = () =>
          subject.inSession(subject.coordinator, () =>
            subject.runner.waitForWorkers(runId, 200),
          );
        expect(await wait()).toEqual([
          {
            kind,
            taskId: build,
            summary: "Built it",
            result: "Built and committed.",
          },
        ]);
        expect(await wait()).toEqual([]);
      },
    );
  });
}
