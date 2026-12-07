import { describe, expect, it } from "vitest";
import type {
  PipelineSettings,
  ProjectSettings,
  StepSettings,
} from "../../src/data/project-settings.contract/index.ts";
import { createPipelines } from "../../src/logic/pipeline/index.ts";
import {
  MissingPipelinesError,
  PipelineError,
} from "../../src/logic/pipeline.contract/index.ts";

const noSetup = { agent: null, model: null, effort: null };

function pipeline(
  name: string,
  facts: Partial<PipelineSettings> = {},
): PipelineSettings {
  return {
    name,
    file: `.oxolotl/pipelines/${name}.json`,
    coordinator: noSetup,
    steps: [
      { step: "build", deps: [] },
      { step: "verify", deps: ["build"] },
    ],
    fix: { step: "fix", rounds: 3 },
    merge: "human",
    ...facts,
  };
}

function stepFile(
  id: string,
  kind: StepSettings["kind"],
  facts: Partial<StepSettings> = {},
): StepSettings {
  return {
    id,
    file: `.oxolotl/steps/${id}.md`,
    kind,
    purpose: null,
    ...noSetup,
    brief: `${id} {id}`,
    ...facts,
  };
}

const stepFiles = [
  stepFile("build", "build"),
  stepFile("verify", "verify"),
  stepFile("fix", "fix"),
];

function pipelinesOf(
  files: PipelineSettings[],
  steps: StepSettings[] = stepFiles,
) {
  const settings: ProjectSettings = {
    context: () => Promise.reject(new Error("not read")),
    writePipeline: () => Promise.reject(new Error("not written")),
    writeStep: () => Promise.reject(new Error("not written")),
    createPipeline: () => Promise.reject(new Error("not written")),
    createStep: () => Promise.reject(new Error("not written")),
    pipelines: async () => files,
    steps: async () => steps,
    scale: () => Promise.reject(new Error("not read")),
  };
  return createPipelines(settings);
}

describe("pipeline", () => {
  it("refuses even default without any pipeline file and says to run init", async () => {
    const read = pipelinesOf([]).pipeline("default");
    await expect(read).rejects.toThrow(MissingPipelinesError);
    await expect(read).rejects.toThrow("Run init");
  });

  it("takes steps, deps and fix rounds from its file", async () => {
    const file = pipeline("default", {
      steps: [{ step: "build", deps: [] }],
      fix: { step: "fix", rounds: 1 },
    });
    const read = await pipelinesOf([file]).pipeline("default");
    expect(read.file).toBe(file.file);
    expect(read.steps.map((step) => step.id)).toEqual(["build"]);
    expect(read.fix?.rounds).toBe(1);
  });

  it("has no fix step for a file without fix", async () => {
    const read = await pipelinesOf([pipeline("lean", { fix: null })]).pipeline(
      "lean",
    );
    expect(read.fix).toBeNull();
  });

  it("finds a file by its name", async () => {
    const read = await pipelinesOf([pipeline("careful")]).pipeline("careful");
    expect(read.name).toBe("careful");
  });

  it("takes the coordinator from the file", async () => {
    const coordinator = { agent: "claude", model: "opus", effort: "high" };
    const read = await pipelinesOf([
      pipeline("careful", { coordinator }),
    ]).pipeline("careful");
    expect(read.coordinator).toEqual(coordinator);
  });

  it("takes a step's kind, brief and setup from its step file", async () => {
    const build = stepFile("build", "build", {
      agent: "codex",
      model: "big",
      effort: "low",
      brief: "Do it.",
    });
    const read = await pipelinesOf(
      [pipeline("careful")],
      [build, ...stepFiles.slice(1)],
    ).pipeline("careful");
    expect(read.steps[0]).toMatchObject({
      id: "build",
      file: build.file,
      kind: "build",
      agent: "codex",
      model: "big",
      effort: "low",
      brief: "Do it.",
    });
    expect(read.steps[1]).toMatchObject({
      id: "verify",
      file: ".oxolotl/steps/verify.md",
    });
  });

  it("rejects an unknown name and names the known ones", async () => {
    const read = pipelinesOf([pipeline("careful")]).pipeline("fast");
    await expect(read).rejects.toThrow(PipelineError);
    await expect(read).rejects.toThrow("Known: careful.");
  });

  it("rejects a pipeline with a missing step file and names the file and init", async () => {
    const file = pipeline("careful", {
      steps: [{ step: "lint", deps: [] }],
    });
    const read = pipelinesOf([file]).pipeline("careful");
    await expect(read).rejects.toThrow(PipelineError);
    await expect(read).rejects.toThrow(
      /names the step "lint", whose file \.oxolotl\/steps\/lint\.md is missing\. Write it, or run init/,
    );
  });

  it("names init for a missing default pipeline beside others", async () => {
    const read = pipelinesOf([pipeline("careful")]).pipeline("default");
    await expect(read).rejects.toThrow(
      /\.oxolotl\/pipelines\/default\.json is missing.*run init/,
    );
  });
});

describe("names", () => {
  it("lists the pipeline files, sorted", async () => {
    const pipelines = pipelinesOf([pipeline("fast"), pipeline("careful")]);
    expect(await pipelines.names()).toEqual(["careful", "fast"]);
  });

  it("refuses a project without any pipeline file and says to run init", async () => {
    const names = pipelinesOf([]).names();
    await expect(names).rejects.toThrow(MissingPipelinesError);
    await expect(names).rejects.toThrow("Run init");
  });
});

describe("check", () => {
  const found = (file: PipelineSettings, steps: StepSettings[] = stepFiles) =>
    pipelinesOf([file], steps).check();

  it("finds nothing in a sound pipeline", async () => {
    expect(await found(pipeline("default"))).toEqual([]);
  });

  it("finds nothing in a pipeline of steps from step files", async () => {
    const file = pipeline("custom", {
      steps: [
        { step: "write", deps: [] },
        { step: "review", deps: ["write"] },
      ],
      fix: { step: "repair", rounds: 1 },
    });
    const steps = [
      stepFile("write", "build"),
      stepFile("review", "verify"),
      stepFile("repair", "fix"),
    ];
    expect(await found(file, steps)).toEqual([]);
  });

  it("reports a step that no step file has", async () => {
    const file = pipeline("names", {
      steps: [
        { step: "author", deps: [] },
        { step: "verify", deps: ["author"] },
      ],
      fix: { step: "editor", rounds: 1 },
    });
    expect(await found(file)).toEqual([
      {
        severity: "error",
        rule: "unknown-step",
        pipeline: "names",
        file: ".oxolotl/pipelines/names.json",
        step: "author",
        stepFile: ".oxolotl/steps/author.md",
      },
      expect.objectContaining({ rule: "unknown-step", step: "editor" }),
    ]);
  });

  it("reports a fix step in the steps and a build step as the fix step", async () => {
    const file = pipeline("kinds", {
      steps: [
        { step: "build", deps: [] },
        { step: "patch", deps: ["build"] },
      ],
      fix: { step: "verify", rounds: 1 },
    });
    expect(
      await found(file, [...stepFiles, stepFile("patch", "fix")]),
    ).toMatchObject([
      { rule: "wrong-kind", step: "patch", kind: "fix", place: "steps" },
      { rule: "wrong-kind", step: "verify", kind: "verify", place: "fix" },
    ]);
  });

  it("reports an unknown dep", async () => {
    const file = pipeline("deps", {
      steps: [
        { step: "build", deps: [] },
        { step: "verify", deps: ["build", "lint"] },
      ],
    });
    expect(await found(file)).toMatchObject([
      { rule: "unknown-dep", step: "verify", dep: "lint" },
    ]);
  });

  it("reports steps that wait for each other in a cycle", async () => {
    const file = pipeline("cycle", {
      steps: [
        { step: "build", deps: ["verify"] },
        { step: "verify", deps: ["build"] },
      ],
    });
    expect(await found(file)).toMatchObject([
      { rule: "dep-cycle", steps: ["build", "verify"] },
    ]);
  });

  it("reports a project without any pipeline file and names the one init writes", async () => {
    expect(await pipelinesOf([]).check()).toEqual([
      {
        severity: "error",
        rule: "missing-pipeline",
        pipeline: "default",
        file: ".oxolotl/pipelines/default.json",
      },
    ]);
  });

  it("reports a step that the pipeline lists more than once", async () => {
    const file = pipeline("twice", {
      steps: [
        { step: "build", deps: [] },
        { step: "build", deps: [] },
      ],
    });
    expect(await found(file)).toMatchObject([
      { rule: "duplicate-step", step: "build" },
    ]);
  });

  it("reports a step id like a task of a fix round", async () => {
    const file = pipeline("rounds", {
      steps: [
        { step: "build-1", deps: [] },
        { step: "fix", deps: [] },
      ],
      fix: { step: "repair", rounds: 1 },
    });
    const steps = [
      stepFile("build-1", "build"),
      stepFile("fix", "build"),
      stepFile("repair", "fix"),
    ];
    expect(await found(file, steps)).toMatchObject([
      { rule: "round-step-id", step: "build-1" },
      { rule: "round-step-id", step: "fix" },
    ]);
  });
});
