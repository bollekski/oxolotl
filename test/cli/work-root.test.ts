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
import {
  cli,
  gitProject,
  projectBinPath,
  removeProject,
  stubAgentDiscovery,
} from "./project.ts";

// Runs the built CLI (test/build-cli.ts) in projects with and without the ProjectContext file, which names
// the folder of the work store as `work`.
let project: string;

afterEach(async () => {
  await removeProject(project);
});

function run(cwd: string, ...args: string[]) {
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

function ids(cwd: string, command: "status" | "next"): string[] {
  const output = JSON.parse(run(cwd, command, "--json").stdout) as {
    items: { id: string }[];
  };
  return output.items.map((item) => item.id);
}

describe("without the ProjectContext file", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
    await rm(join(project, contextFile));
  });

  it("every command fails, names the file and says to run init", () => {
    for (const command of ["status", "next", "check"]) {
      const result = run(project, command);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain(join(project, contextFile));
      expect(result.stderr).toContain("Run init");
    }
  });
});

describe("with work: plan/", () => {
  beforeEach(async () => {
    project = await gitProject("custom-root");
  });

  it("status and next read plan/", () => {
    expect(ids(project, "status")).toEqual(["alpha", "alpha/010-first"]);
    expect(ids(project, "next")).toEqual(["alpha/010-first"]);
  });

  it("check locates findings in the files under plan/", async () => {
    await writeFile(
      join(project, "plan/alpha/020-stray.md"),
      "---\ntype: story\nblocked_by: [alpha/999-missing]\n---\n# Stray\n\n## Acceptance criteria\n- [ ] One\n",
    );
    const output = JSON.parse(run(project, "check", "--json").stdout) as {
      findings: { location: string }[];
    };
    expect(output.findings.map((finding) => finding.location)).toEqual([
      "plan/alpha/020-stray.md",
    ]);
  });

  it("built and verified write into plan/", async () => {
    expect(
      run(project, "built", "alpha/010-first", "--sha", "abcdef1").exitCode,
    ).toBe(0);
    expect(
      run(
        project,
        "verified",
        "alpha/010-first",
        "--by",
        "v",
        "--sha",
        "abcdef1",
      ).exitCode,
    ).toBe(0);
    expect(
      await readFile(join(project, "plan/alpha/010-first.md"), "utf8"),
    ).toMatch(/built: abcdef1\nverified: abcdef1 v\n/);
  });

  it("finds the project root from a subfolder", () => {
    expect(ids(join(project, "plan/alpha"), "status")).toEqual([
      "alpha",
      "alpha/010-first",
    ]);
  });
});

describe("an invalid ProjectContext file", () => {
  beforeEach(async () => {
    project = await gitProject("basic");
  });

  it.each([
    ["broken JSON", '{"work": ["reqs"\n', /invalid JSON: .+\. Fix the file\./],
    ["no mapping", '["reqs"]\n', /no mapping/],
    ["work that is no string", '{"work": 3}\n', /work is 3\./],
    [
      "work outside the project",
      '{"work": "../elsewhere"}\n',
      /work is "\.\.\/elsewhere"\./,
    ],
  ])("%s ends with exit 1 naming file and error", async (_, content, error) => {
    await writeContextFile(project, content);
    for (const command of ["status", "next", "check"]) {
      const result = run(project, command);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain(join(project, contextFile));
      expect(result.stderr).toMatch(error);
    }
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
    for (const command of ["status", "next", "check", "init"]) {
      const result = run(project, command);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toContain(join(project, formerContextFile));
      expect(result.stderr).toContain(
        `git mv ${formerContextFile} ${contextFile}`,
      );
    }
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
