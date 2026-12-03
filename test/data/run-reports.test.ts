import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createGitRunReports } from "../../src/data/run-reports.git/index.ts";
import { gitProject, removeProject } from "../cli/project.ts";

// Saves reports into a fresh git repository with a committer of its own.
let dir: string;
const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();

beforeEach(async () => {
  dir = await gitProject();
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
});
afterEach(() => removeProject(dir));

describe("run reports in git", () => {
  it("puts a story id with / into subfolders of the config folder", async () => {
    const saved = await createGitRunReports({ projectDir: dir }).save(
      "release-1/010-alpha/020-open",
      "# Report\n",
    );
    expect(saved).toEqual({
      file: ".oxolotl/runs/release-1/010-alpha/020-open.md",
      commit: git("rev-parse", "HEAD"),
    });
    expect(await readFile(join(dir, saved.file), "utf8")).toBe("# Report\n");
  });

  it("leaves other staged changes out of its commit", async () => {
    execFileSync("sh", ["-c", "echo other > other.txt && git add other.txt"], {
      cwd: dir,
    });
    await createGitRunReports({ projectDir: dir }).save("010-open", "# R\n");
    expect(git("show", "--name-only", "--format=", "HEAD")).toBe(
      ".oxolotl/runs/010-open.md",
    );
    expect(git("diff", "--cached", "--name-only")).toBe("other.txt");
  });

  it("adds no commit for an unchanged report and names the one that holds it", async () => {
    const reports = createGitRunReports({ projectDir: dir });
    const first = await reports.save("010-open", "# R\n");
    const second = await reports.save("010-open", "# R\n");
    expect(second).toEqual(first);
    expect(git("rev-list", "--count", "HEAD")).toBe("1");
  });
});
