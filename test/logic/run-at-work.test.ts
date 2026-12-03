import { describe, expect, it } from "vitest";
import { tasksAtWork } from "../../src/logic/pipeline/at-work.ts";
import {
  type Pipeline,
  PipelineError,
} from "../../src/logic/pipeline.contract/index.ts";
import type { Runner, RunTask } from "../../src/logic/runner.contract/index.ts";

// Which agent works on which story: the step in a task's title gives the step, the step the agent.

const refuse = async (): Promise<never> => {
  throw new Error("atWork only lists tasks");
};

function runnerWith(tasks: Record<string, RunTask[]>): Runner {
  return {
    ownHandleInShell: "$SELF",
    launchAgent: async () => {
      throw new Error("These tests start no single session.");
    },
    launchAgentInWorktree: async () => {
      throw new Error("These tests start no single session.");
    },
    agentChoices: {},
    skillInvocation: (_agent, skill) => `/${skill}`,
    agentSkills: () => {
      throw new Error("AtWork installs no skills.");
    },
    installedAgents: async () => {
      throw new Error("These tests start no single session.");
    },
    defaultAgent: "agent-default",
    create: refuse,
    coordinatorClosed: refuse,
    startCoordinator: refuse,
    addTasks: refuse,
    runOf: refuse,
    tasksOf: async (runId) => {
      const listed = tasks[runId];
      if (listed === undefined) throw new Error(`no run ${runId}`);
      return listed;
    },
  };
}

const task = (title: string, worker: string | null): RunTask => ({
  taskId: `task ${title}`,
  title,
  state: worker === null ? "completed" : "open",
  worker,
});

const noAgent = { agent: null, model: null, effort: null };
const stepOf = (id: string) => ({
  id,
  file: `.oxolotl/steps/${id}.md`,
  ...noAgent,
  brief: id,
});

const withAgents: Pipeline = {
  name: "default",
  file: ".oxolotl/pipelines/default.json",
  coordinator: noAgent,
  steps: [
    { ...stepOf("build"), kind: "build", deps: [] },
    { ...stepOf("verify"), kind: "verify", deps: ["build"] },
  ],
  fix: { ...stepOf("fix"), agent: "agent-b", rounds: 2 },
  merge: "human",
};

const atWork = (runner: Runner, runs: { story: string; runId: string }[]) =>
  tasksAtWork(
    {
      pipelines: {
        pipeline: async () => withAgents,
        names: refuse,
        check: refuse,
        saveSetups: refuse,
        writeStarter: refuse,
      },
      runner,
    },
    runs,
    "default",
  );

describe("atWork", () => {
  it("names step and agent of every held task of the story, a fix round's by the fix step and verify step", async () => {
    const runner = runnerWith({
      run_1: [
        task("a/010 build", null),
        task("a/010 verify", "term_v"),
        task("a/010 fix-1", "term_f"),
        task("a/010 verify-1", "term_v1"),
        task("other task", "term_x"),
      ],
    });

    expect(await atWork(runner, [{ story: "a/010", runId: "run_1" }])).toEqual([
      {
        story: "a/010",
        runId: "run_1",
        taskId: "task a/010 verify",
        step: "verify",
        agent: "agent-default",
        worker: "term_v",
      },
      {
        story: "a/010",
        runId: "run_1",
        taskId: "task a/010 fix-1",
        step: "fix",
        agent: "agent-b",
        worker: "term_f",
      },
      {
        story: "a/010",
        runId: "run_1",
        taskId: "task a/010 verify-1",
        step: "verify",
        agent: "agent-default",
        worker: "term_v1",
      },
    ]);
  });

  it("refuses a held task whose title names no step of the pipeline", async () => {
    const runner = runnerWith({ run_1: [task("a/010 review", "term_r")] });

    await expect(
      atWork(runner, [{ story: "a/010", runId: "run_1" }]),
    ).rejects.toThrow(PipelineError);
  });
});
