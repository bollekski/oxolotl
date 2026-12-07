import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true });
});

async function settingsInNewProject() {
  const projectDir = await mkdtemp(join(tmpdir(), "oxolotl-pipeline-"));
  dirs.push(projectDir);
  return { projectDir, settings: createJsonProjectSettings({ projectDir }) };
}

const noSetup = { agent: null, model: null, effort: null };

describe("writePipeline", () => {
  it("writes a pipeline the reader reads back, leaving unset coordinator fields and empty deps out", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const pipeline = {
      name: "fast",
      coordinator: { agent: "claude", model: "opus", effort: null },
      steps: [{ step: "build", deps: [] }],
      fix: { step: "fix", rounds: 1 },
      merge: "human" as const,
    };
    const file = await settings.writePipeline(pipeline);
    expect(file).toBe(".oxolotl/pipelines/fast.json");
    const json = JSON.parse(await readFile(join(projectDir, file), "utf8"));
    expect(json.coordinator).toEqual({ agent: "claude", model: "opus" });
    expect(json.steps[0]).not.toHaveProperty("deps");
    expect(await settings.pipelines()).toEqual([{ ...pipeline, file }]);
  });

  it("leaves the coordinator out of the file when the runner chooses it", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const file = await settings.writePipeline({
      name: "plain",
      coordinator: noSetup,
      steps: [{ step: "build", deps: [] }],
      fix: { step: "fix", rounds: 1 },
      merge: "human",
    });
    const json = JSON.parse(await readFile(join(projectDir, file), "utf8"));
    expect(json).not.toHaveProperty("coordinator");
  });

  it("leaves fix out of the file for a pipeline without fix rounds", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const pipeline = {
      name: "lean",
      coordinator: noSetup,
      steps: [{ step: "build", deps: [] }],
      fix: null,
      merge: "auto" as const,
    };
    const file = await settings.writePipeline(pipeline);
    const json = JSON.parse(await readFile(join(projectDir, file), "utf8"));
    expect(json).not.toHaveProperty("fix");
    expect(await settings.pipelines()).toEqual([{ ...pipeline, file }]);
  });

  it("writes the merge gate the reader reads back", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const file = await settings.writePipeline({
      name: "merging",
      coordinator: noSetup,
      steps: [{ step: "build", deps: [] }],
      fix: null,
      merge: "auto",
    });
    const json = JSON.parse(await readFile(join(projectDir, file), "utf8"));
    expect(json.merge).toBe("auto");
  });
});

describe("writeStep", () => {
  it("writes a step file the reader reads back, leaving unset setup fields out", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const step = {
      id: "review",
      kind: "verify" as const,
      purpose: "review" as const,
      agent: "claude",
      model: null,
      effort: "high",
      brief: "Check {id} and run /code-review.",
    };
    const file = await settings.writeStep(step);
    expect(file).toBe(".oxolotl/steps/review.md");
    const source = await readFile(join(projectDir, file), "utf8");
    expect(source).toContain("kind: verify");
    expect(source).toContain("purpose: review");
    expect(source).toContain("agent: claude");
    expect(source).toContain("effort: high");
    expect(source).not.toContain("model:");
    expect(await settings.steps()).toEqual([{ ...step, file }]);
  });

  it("replaces the file of the same id", async () => {
    const { settings } = await settingsInNewProject();
    const step = {
      id: "build",
      kind: "build" as const,
      purpose: null,
      ...noSetup,
    };
    await settings.writeStep({ ...step, brief: "one" });
    await settings.writeStep({ ...step, brief: "two" });
    expect(await settings.steps()).toMatchObject([
      { id: "build", brief: "two" },
    ]);
  });
});

describe("createStep and createPipeline", () => {
  it("write a new file and leave an existing one as it is", async () => {
    const { projectDir, settings } = await settingsInNewProject();
    const step = {
      id: "build",
      kind: "build" as const,
      purpose: null,
      ...noSetup,
    };
    expect(await settings.createStep({ ...step, brief: "mine" })).toBe(
      ".oxolotl/steps/build.md",
    );
    expect(await settings.createStep({ ...step, brief: "starter" })).toBe(null);
    expect(await settings.steps()).toMatchObject([{ brief: "mine" }]);

    const pipeline = {
      name: "default",
      coordinator: noSetup,
      steps: [{ step: "build", deps: [] }],
      fix: null,
      merge: "human" as const,
    };
    expect(await settings.createPipeline(pipeline)).toBe(
      ".oxolotl/pipelines/default.json",
    );
    const before = await readFile(
      join(projectDir, ".oxolotl/pipelines/default.json"),
      "utf8",
    );
    expect(await settings.createPipeline({ ...pipeline, merge: "auto" })).toBe(
      null,
    );
    expect(
      await readFile(
        join(projectDir, ".oxolotl/pipelines/default.json"),
        "utf8",
      ),
    ).toBe(before);
  });
});
