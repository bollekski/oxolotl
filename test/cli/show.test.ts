import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over test/fixtures/basic; show only reads.
const project = fixtureProjects("basic");

function run(...args: string[]) {
  const result = spawnSync("node", [cli, ...args], {
    cwd: project("basic"),
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

describe("show", () => {
  it("--json gives a story's title, text, criteria with tick and lines, and stored facts", async () => {
    const result = run("show", "release-1/010-alpha/040-unmet", "--json");
    expect(result.stderr).toBe("");
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/show.story.json",
    );
  });

  it("--json gives a debt with its stored facts", async () => {
    const result = run("show", "debt/flaky-parser", "--json");
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/show.debt.json",
    );
  });

  it("--json gives a feature's text and a todo's dates", () => {
    const feature = JSON.parse(
      run("show", "release-1/010-alpha", "--json").stdout,
    );
    expect(feature).toMatchObject({
      type: "feature",
      criteria: [],
      built: null,
    });
    const todo = JSON.parse(run("show", "todos/040-done", "--json").stdout);
    expect(todo).toMatchObject({ type: "todo", criteria: [] });
    expect(todo.done).not.toBeNull();
  });

  it("prints the facts, the body and the numbered criteria for people", async () => {
    const result = run("show", "release-1/010-alpha/030-verified");
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/show.story.txt",
    );
  });

  it("gives the run report with its findings, null without one", async () => {
    const dir = await gitProject("basic");
    try {
      const report = "# Review\n\n## Findings\n\n- `src/a.ts:3`: wrong order\n";
      const file = join(dir, ".oxolotl/runs/release-1/010-alpha/040-unmet.md");
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, report);
      const show = (...args: string[]) =>
        spawnSync("node", [cli, "show", ...args], {
          cwd: dir,
          encoding: "utf8",
        });
      const json = JSON.parse(
        show("release-1/010-alpha/040-unmet", "--json").stdout,
      );
      expect(json.report).toBe(report);
      const other = JSON.parse(
        show("release-1/010-alpha/030-verified", "--json").stdout,
      );
      expect(other.report).toBeNull();
      const text = show("release-1/010-alpha/040-unmet").stdout;
      expect(text).toMatch(
        /\nRun report:\n# Review\n\n## Findings\n\n- `src\/a\.ts:3`: wrong order\n$/,
      );
      expect(show("release-1/010-alpha/030-verified").stdout).not.toContain(
        "Run report:",
      );
    } finally {
      await removeProject(dir);
    }
  });

  it("exits 1 for an unknown id, naming it and status as the next step", () => {
    const result = run("show", "release-1/999-missing", "--json");
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("release-1/999-missing");
    expect(result.stderr).toContain("oxo status");
  });

  it("needs exactly one id", () => {
    expect(run("show").exitCode).toBe(2);
    expect(run("show", "a", "b").exitCode).toBe(2);
  });
});
