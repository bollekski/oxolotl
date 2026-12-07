import { describe, expect, it } from "vitest";
import type { RunSetups } from "../../src/data/run-checkouts.contract/index.ts";
import { tasksAtWork } from "../../src/logic/pipeline/at-work.ts";
import {
  type Pipeline,
  PipelineError,
} from "../../src/logic/pipeline.contract/index.ts";
import { untouched } from "./run-stubs.ts";

// Which agent works on which story: the step in a task's title gives the step, the step the agent.

const noAgent = { agent: null, model: null, effort: null };
const stepOf = (id: string) => ({
  id,
  file: `.oxolotl/steps/${id}.md`,
  ...noAgent,
  purpose: null,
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

const refuse = async (): Promise<never> => {
  throw new Error("atWork only reads pipelines");
};

const atWork = (
  runs: { story: string; runId: string; pipeline: string }[],
  held: { title: string; worker: string }[],
  setups: Record<string, RunSetups> = {},
) =>
  tasksAtWork(
    {
      pipelines: {
        pipeline: async (name) => {
          if (name !== "default")
            throw new PipelineError(`no pipeline ${name}`);
          return withAgents;
        },
        names: refuse,
        check: refuse,
        saveSetups: refuse,
        writeStarter: refuse,
      },
      runner: { defaultAgent: "agent-default" },
      checkouts: {
        ...untouched.checkouts,
        recordOf: async (runId) => {
          const set = setups[runId];
          return set === undefined
            ? null
            : {
                runId,
                checkout: "/repo",
                coordinator: "term_1",
                branches: null,
                canaryTasks: [],
                setups: set,
              };
        },
      },
    },
    runs,
    held,
  );

const run1 = { story: "a/010", runId: "run_1", pipeline: "default" };

describe("atWork", () => {
  it("names step and agent of every held task of the story, a fix round's by the fix step and verify step", async () => {
    const held = [
      { title: "a/010 verify", worker: "term_v" },
      { title: "a/010 fix-1", worker: "term_f" },
      { title: "a/010 verify-1", worker: "term_v1" },
      { title: "other task", worker: "term_x" },
      { title: "a/0100 build", worker: "term_y" },
    ];

    expect(await atWork([run1], held)).toEqual([
      {
        story: "a/010",
        runId: "run_1",
        step: "verify",
        agent: "agent-default",
        worker: "term_v",
      },
      {
        story: "a/010",
        runId: "run_1",
        step: "fix",
        agent: "agent-b",
        worker: "term_f",
      },
      {
        story: "a/010",
        runId: "run_1",
        step: "verify",
        agent: "agent-default",
        worker: "term_v1",
      },
    ]);
  });

  it("names the agent the run's start set for a step in place of the pipeline's", async () => {
    const setups = {
      run_1: {
        coordinator: null,
        steps: { fix: { agent: "agent-c", model: null, effort: null } },
      },
    };
    expect(
      await atWork(
        [run1],
        [{ title: "a/010 fix-1", worker: "term_f" }],
        setups,
      ),
    ).toMatchObject([{ step: "fix", agent: "agent-c" }]);
  });

  it("keeps naming agents when the run's record sets a step the pipeline no longer has", async () => {
    const setups = {
      run_1: {
        coordinator: null,
        steps: {
          gone: { agent: "agent-x", model: null, effort: null },
          fix: { agent: "agent-c", model: null, effort: null },
        },
      },
    };
    expect(
      await atWork(
        [run1],
        [{ title: "a/010 fix-1", worker: "term_f" }],
        setups,
      ),
    ).toMatchObject([{ step: "fix", agent: "agent-c" }]);
  });

  it("gives the task of an item in two runs to the later run", async () => {
    const run2 = { ...run1, runId: "run_2" };

    expect(
      await atWork([run1, run2], [{ title: "a/010 build", worker: "term_b" }]),
    ).toMatchObject([{ runId: "run_2" }]);
  });

  it("refuses a held task whose title names no step of the pipeline", async () => {
    await expect(
      atWork([run1], [{ title: "a/010 review", worker: "term_r" }]),
    ).rejects.toThrow(PipelineError);
  });

  it("refuses a run whose pipeline is unknown, while no worker holds its tasks", async () => {
    await expect(atWork([{ ...run1, pipeline: "gone" }], [])).rejects.toThrow(
      /gone/,
    );
  });
});
