import { describe, expect, it } from "vitest";
import type {
  PipelineSettings,
  ProjectSettings,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";
import {
  type AgentSetup,
  PipelineError,
  type PipelineSetups,
} from "../../src/logic/pipeline.contract/index.ts";

const noSetup: AgentSetup = { agent: null, model: null, effort: null };
const codex: AgentSetup = { agent: "codex", model: "big", effort: "low" };

const setupsOf = (
  coordinator: AgentSetup,
  step: AgentSetup,
): PipelineSetups => ({
  coordinator,
  steps: { build: step, verify: step, fix: step },
});

const stepFile = (id: string, kind: StepSettings["kind"]): StepSettings => ({
  id,
  file: `.oxolotl/steps/${id}.md`,
  kind,
  purpose: null,
  ...noSetup,
  brief: `${id} brief`,
});

const stepFiles = [
  stepFile("build", "build"),
  stepFile("verify", "verify"),
  stepFile("fix", "fix"),
];

const defaultFile: PipelineSettings = {
  name: "default",
  file: ".oxolotl/pipelines/default.json",
  coordinator: noSetup,
  steps: [
    { step: "build", deps: [] },
    { step: "verify", deps: ["build"] },
  ],
  fix: { step: "fix", rounds: 2 },
  merge: "human",
};

function pipelinesWith(
  files: PipelineSettings[] = [defaultFile],
  steps: StepSettings[] = stepFiles,
) {
  const pipelinesWritten: Omit<PipelineSettings, "file">[] = [];
  const stepsWritten: Omit<StepSettings, "file">[] = [];
  const settings: ProjectSettings = {
    context: () => Promise.reject(new Error("not read")),
    pipelines: async () => files,
    steps: async () => steps,
    scale: () => Promise.reject(new Error("not read")),
    writePipeline: async (pipeline) => {
      pipelinesWritten.push(pipeline);
      return `.oxolotl/pipelines/${pipeline.name}.json`;
    },
    writeStep: async (step) => {
      stepsWritten.push(step);
      return `.oxolotl/steps/${step.id}.md`;
    },
    createPipeline: async (pipeline) => {
      if (files.some(({ name }) => name === pipeline.name)) return null;
      pipelinesWritten.push(pipeline);
      return `.oxolotl/pipelines/${pipeline.name}.json`;
    },
    createStep: async (step) => {
      if (steps.some(({ id }) => id === step.id)) return null;
      stepsWritten.push(step);
      return `.oxolotl/steps/${step.id}.md`;
    },
  };
  return {
    pipelines: createPipelines(settings),
    pipelinesWritten,
    stepsWritten,
  };
}

describe("saveSetups", () => {
  it("writes the changed coordinator to the pipeline file and each changed step to its step file", async () => {
    const { pipelines, pipelinesWritten, stepsWritten } = pipelinesWith();
    const files = await pipelines.saveSetups("default", setupsOf(codex, codex));
    expect(files).toEqual([
      ".oxolotl/pipelines/default.json",
      ".oxolotl/steps/build.md",
      ".oxolotl/steps/verify.md",
      ".oxolotl/steps/fix.md",
    ]);
    expect(pipelinesWritten).toMatchObject([
      { name: "default", coordinator: codex },
    ]);
    expect(pipelinesWritten[0]?.steps.map((step) => step.step)).toEqual([
      "build",
      "verify",
    ]);
    expect(
      stepsWritten.map((step) => [step.id, step.kind, step.agent]),
    ).toEqual([
      ["build", "build", "codex"],
      ["verify", "verify", "codex"],
      ["fix", "fix", "codex"],
    ]);
    expect(stepsWritten[0]?.brief).toBe("build brief");
  });

  it("writes nothing for a setup that did not change", async () => {
    const { pipelines, pipelinesWritten, stepsWritten } = pipelinesWith();
    const files = await pipelines.saveSetups(
      "default",
      setupsOf(noSetup, noSetup),
    );
    expect(files).toEqual([]);
    expect(pipelinesWritten).toEqual([]);
    expect(stepsWritten).toEqual([]);
  });

  it("keeps the brief and kind of a step file when it changes the step's setup", async () => {
    const build: StepSettings = {
      id: "build",
      file: ".oxolotl/steps/build.md",
      kind: "build",
      purpose: null,
      ...noSetup,
      brief: "My own brief.",
    };
    const { pipelines, stepsWritten } = pipelinesWith(undefined, [
      build,
      ...stepFiles.slice(1),
    ]);
    await pipelines.saveSetups("default", {
      coordinator: noSetup,
      steps: { build: codex, verify: noSetup, fix: noSetup },
    });
    expect(stepsWritten).toEqual([
      {
        id: "build",
        kind: "build",
        purpose: null,
        brief: "My own brief.",
        ...codex,
      },
    ]);
  });

  it("refuses steps that are not exactly the pipeline's", async () => {
    const { pipelines, pipelinesWritten, stepsWritten } = pipelinesWith();
    const fewer: PipelineSetups = {
      coordinator: codex,
      steps: { build: codex, verify: codex },
    };
    await expect(pipelines.saveSetups("default", fewer)).rejects.toThrow(
      PipelineError,
    );
    expect(pipelinesWritten).toEqual([]);
    expect(stepsWritten).toEqual([]);
  });

  it("refuses an unknown pipeline", async () => {
    const { pipelines } = pipelinesWith();
    await expect(
      pipelines.saveSetups("nope", setupsOf(noSetup, noSetup)),
    ).rejects.toThrow(PipelineError);
  });
});

describe("writeStarter", () => {
  it("writes the default pipeline and its build, verify and fix steps into a project without them", async () => {
    const { pipelines, pipelinesWritten, stepsWritten } = pipelinesWith([], []);
    expect(await pipelines.writeStarter()).toEqual([
      ".oxolotl/steps/build.md",
      ".oxolotl/steps/verify.md",
      ".oxolotl/steps/fix.md",
      ".oxolotl/pipelines/default.json",
    ]);
    expect(pipelinesWritten).toMatchObject([
      {
        name: "default",
        coordinator: noSetup,
        steps: [
          { step: "build", deps: [] },
          { step: "verify", deps: ["build"] },
        ],
        fix: { step: "fix", rounds: 2 },
        merge: "human",
      },
    ]);
    expect(stepsWritten.map(({ id, kind }) => [id, kind])).toEqual([
      ["build", "build"],
      ["verify", "verify"],
      ["fix", "fix"],
    ]);
    for (const step of stepsWritten.filter(({ kind }) => kind !== "verify")) {
      expect(step.brief).toContain("record the build all the same");
    }
  });

  it("overwrites no file the project has", async () => {
    const { pipelines, pipelinesWritten, stepsWritten } = pipelinesWith(
      [defaultFile],
      [stepFile("verify", "verify")],
    );
    expect(await pipelines.writeStarter()).toEqual([
      ".oxolotl/steps/build.md",
      ".oxolotl/steps/fix.md",
    ]);
    expect(pipelinesWritten).toEqual([]);
    expect(stepsWritten.map(({ id }) => id)).toEqual(["build", "fix"]);
  });
});
