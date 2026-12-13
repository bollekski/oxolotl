import { execFileSync, spawnSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contextFile } from "../../src/cross-cutting/product.model/index.ts";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { invokeJson } from "./invoke.ts";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Size and risk through the CLI over fixture projects, as the
// feature spec of the size scale decides in "Testentscheidungen".
const project = fixtureProjects("scaled", "scale-invalid");

function run(dir: string, command: string, ...options: string[]) {
  const result = spawnSync("node", [cli, command, ...options], {
    cwd: dir,
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

function statusJson(dir: string) {
  return invokeJson(dir, ["status"]);
}

describe("status --json with size and risk", () => {
  it("matches the snapshot of schema version 4", async () => {
    await expect(
      run(project("scaled"), "status", "--json").stdout,
    ).toMatchFileSnapshot("__snapshots__/status.scaled.json");
  });

  it("fails on an invalid setting and names check", () => {
    const { exitCode, stderr } = run(
      project("scale-invalid"),
      "status",
      "--json",
    );
    expect(exitCode).toBe(1);
    expect(stderr).toMatch(/oxolotl\.json: size is "huge"\. Run check/);
  });
});

describe("status with settings of the ProjectContext", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await gitProject("basic");
  });

  afterEach(async () => {
    await removeProject(dir);
  });

  async function settings(value: object) {
    await writeContextFile(dir, settingsJson(value));
  }

  it("fails on gates and names where the merge gate went", async () => {
    await settings({ gates: { medium: { merge: "auto" } } });
    const { exitCode, stderr } = run(dir, "status", "--json");
    expect(exitCode).toBe(1);
    expect(stderr).toMatch(/oxolotl\.json: gates is gone: write "merge"/);
  });

  it("stays within the guide values of a size that fits", async () => {
    await settings({ size: "m", risk: "high" });
    expect(await statusJson(dir)).toMatchObject({
      size: "m",
      risk: "high",
      proposedStages: [1, 2, 3, 4, 5, 6],
      factory: "yes",
      growth: null,
    });
    expect(run(dir, "check", "--json").stdout).not.toMatch(/outgrown-size/);
  });

  it("proposes architecture for size s and stage 6 for every size", async () => {
    await settings({ size: "s", risk: "low" });
    expect((await statusJson(dir)).proposedStages).toEqual([1, 2, 3, 4, 5, 6]);
    await settings({ size: "s", risk: "medium" });
    expect((await statusJson(dir)).proposedStages).toEqual([1, 2, 3, 4, 5, 6]);
    await settings({ size: "xs", risk: "high" });
    expect((await statusJson(dir)).proposedStages).toEqual([1, 2, 3, 6]);
    await settings({ size: "xs" });
    expect((await statusJson(dir)).proposedStages).toEqual([1, 2, 3, 6]);
  });

  it("shows size and risk on the first line", async () => {
    await settings({ size: "s", risk: "high" });
    const [first] = execFileSync("node", [cli, "status"], {
      cwd: dir,
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "de_DE.UTF-8" },
    }).split("\n");
    expect(first).toBe("Größe s, Risiko high");
  });
});

describe("check with size and risk", () => {
  it("reports every invalid setting as an error", async () => {
    const { stdout, exitCode } = run(
      project("scale-invalid"),
      "check",
      "--json",
    );
    expect(exitCode).toBe(1);
    await expect(stdout).toMatchFileSnapshot(
      "__snapshots__/check.scale-invalid.json",
    );
  });

  it("warns when the tree outgrows the guide values of the size", async () => {
    const { stdout, exitCode } = run(project("scaled"), "check", "--json");
    expect(exitCode).toBe(0);
    expect(JSON.parse(stdout).findings).toMatchObject([
      {
        severity: "warning",
        rule: "outgrown-size",
        id: contextFile,
        location: contextFile,
      },
    ]);
    await expect(run(project("scaled"), "check").stdout).toMatchFileSnapshot(
      "__snapshots__/check.scaled.txt",
    );
  });
});
