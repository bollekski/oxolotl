import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  contextFile,
  formerContextFile,
} from "../../src/cross-cutting/product.model/index.ts";
import { writeContextFile } from "../settings-file.ts";
import { invokeCli, invokeJson } from "./invoke.ts";
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
} from "./project.ts";

let project: string;

afterEach(async () => {
  await removeProject(project);
});

function runBinary(cwd: string, ...args: string[]) {
  const result = spawnSync("node", [cli, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, PATH: projectBinPath(cwd) },
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

async function ids(cwd: string, command: "status" | "next"): Promise<string[]> {
  const output: { items: { id: string }[] } = await invokeJson(cwd, [command]);
  return output.items.map((item) => item.id);
}

describe("without the ProjectContext file", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
    await rm(join(project, contextFile));
  });

  it("every command fails, names the file and says to run init", async () => {
    for (const command of ["status", "next", "check"]) {
      const missing = invokeCli(project, [command]);
      await expect(missing).rejects.toThrow(join(project, contextFile));
      await expect(missing).rejects.toThrow("Run init");
    }
  });
});

describe("with work: plan/", () => {
  beforeEach(async () => {
    project = await gitProject("custom-root");
  });

  it("status and next read plan/", async () => {
    expect(await ids(project, "status")).toEqual(["alpha", "alpha/010-first"]);
    expect(await ids(project, "next")).toEqual(["alpha/010-first"]);
  });

  it("check locates findings in the files under plan/", async () => {
    await writeFile(
      join(project, "plan/alpha/020-stray.md"),
      "---\ntype: story\nblocked_by: [alpha/999-missing]\n---\n# Stray\n\n## Acceptance criteria\n- [ ] One\n",
    );
    const output = JSON.parse(
      (await invokeCli(project, ["check", "--json"])).stdout,
    ) as {
      findings: { location: string }[];
    };
    expect(output.findings.map((finding) => finding.location)).toEqual([
      "plan/alpha/020-stray.md",
    ]);
  });

  it("built and verified write into plan/", async () => {
    const built = await invokeCli(project, [
      "built",
      "alpha/010-first",
      "--sha",
      "abcdef1",
    ]);
    expect(built.exitCode).toBe(0);
    const verified = await invokeCli(project, [
      "verified",
      "alpha/010-first",
      "--by",
      "v",
      "--sha",
      "abcdef1",
    ]);
    expect(verified.exitCode).toBe(0);
    expect(
      await readFile(join(project, "plan/alpha/010-first.md"), "utf8"),
    ).toMatch(/built: abcdef1\nverified: abcdef1 v\n/);
  });

  it("finds the project root from a subfolder", () => {
    expect(
      JSON.parse(
        runBinary(join(project, "plan/alpha"), "status", "--json").stdout,
      ).items.map(({ id }: { id: string }) => id),
    ).toEqual(["alpha", "alpha/010-first"]);
  });
});

describe("an invalid ProjectContext file", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
  });

  it("reports the file and JSON error with exit 1", async () => {
    await writeContextFile(project, '{"work": ["reqs"\n');
    const result = runBinary(project, "status");
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain(join(project, contextFile));
    expect(result.stderr).toMatch(/invalid JSON: .+\. Fix the file\./);
  });
});

describe("a ProjectContext file at the former place", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
    await stubAgentDiscovery(project);
  });

  it.each([
    ["alone", true],
    ["next to the current one", false],
  ])("%s: every command refuses and names the move", async (_, alone) => {
    await cp(join(project, contextFile), join(project, formerContextFile));
    if (alone) await rm(join(project, contextFile));
    const move = `git mv ${formerContextFile} ${contextFile}`;
    for (const command of ["status", "next", "check"]) {
      const refusal = invokeCli(project, [command]);
      await expect(refusal).rejects.toThrow(join(project, formerContextFile));
      await expect(refusal).rejects.toThrow(move);
    }
    const result = runBinary(project, "init");
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain(join(project, formerContextFile));
    expect(result.stderr).toContain(move);
    expect(existsSync(join(project, contextFile))).toBe(!alone);
  });
});

describe("when git finds no repository", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
  });

  it("ends with exit 1 and names the missing repository", () => {
    const result = spawnSync("node", [cli, "status"], {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, GIT_DIR: join(project, "missing") },
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/lies in no git repository/);
  });
});
