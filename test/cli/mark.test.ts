import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a copy of test/fixtures/basic, since built and
// verified write into the work store.
const builtStory = "release-1/010-alpha/020-built";
const openStory = "release-1/010-alpha/010-open";

let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function run(...args: string[]) {
  const result = spawnSync("node", [cli, ...args], {
    cwd: project,
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

function git(...args: string[]): string {
  const result = spawnSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd: project, encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trim();
}

function source(id: string): Promise<string> {
  return readFile(join(project, "reqs", `${id}.md`), "utf8");
}

describe("built", () => {
  it("writes the commit of HEAD without --sha", async () => {
    git("add", ".");
    git("commit", "--quiet", "-m", "fixture");
    const head = git("rev-parse", "HEAD");
    const before = await source(openStory);

    expect(run("built", openStory).exitCode).toBe(0);

    expect(await source(openStory)).toBe(
      before.replace("refs: [docs/brief.md, ADR-0001]\n", `$&built: ${head}\n`),
    );
  });

  it("replaces built in place with --sha and keeps every other byte", async () => {
    const before = await source(builtStory);

    const result = run("built", builtStory, "--sha", "abcdef1");

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe(`built ${builtStory}: abcdef1\n`);
    expect(await source(builtStory)).toBe(
      before.replace("built: 1111111", "built: abcdef1"),
    );
  });

  it("removes the verdict on the earlier build", async () => {
    const before = await source(builtStory);
    run("changes", builtStory, "--by", "verifier-agent", "--sha", "abcdef1");

    expect(run("built", builtStory, "--sha", "abcdef2").exitCode).toBe(0);

    expect(await source(builtStory)).toBe(
      before.replace("built: 1111111", "built: abcdef2"),
    );
  });

  it("answers with --json", async () => {
    const result = run("built", builtStory, "--sha", "abcdef1", "--json");
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot("__snapshots__/built.json");
  });

  it("fails in a repository without commits when --sha is missing", () => {
    const result = run("built", openStory);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(/HEAD/);
  });
});

describe("verified", () => {
  it("writes verified with sha and verifier after the other keys", async () => {
    const before = await source(builtStory);

    const result = run(
      "verified",
      builtStory,
      "--by",
      "verifier-agent",
      "--sha",
      "abcdef1",
    );

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe(
      `verified ${builtStory}: abcdef1 by verifier-agent\n`,
    );
    expect(await source(builtStory)).toBe(
      before.replace(
        "prototype: unknown keys pass through\n",
        "$&verified: abcdef1 verifier-agent\n",
      ),
    );
  });

  it("answers with --json", async () => {
    const result = run(
      "verified",
      builtStory,
      "--by",
      "verifier-agent",
      "--sha",
      "abcdef1",
      "--json",
    );
    expect(result.exitCode).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/verified.json",
    );
  });

  it("needs --by", () => {
    expect(run("verified", builtStory, "--sha", "abcdef1").exitCode).toBe(2);
  });

  it("refuses a verifier with whitespace", () => {
    const result = run(
      "verified",
      builtStory,
      "--by",
      "two words",
      "--sha",
      "abcdef1",
    );
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(/verifier/);
  });
});

describe("changes", () => {
  it("writes the verdict changes and removes verified, and verified removes changes", async () => {
    run("verified", builtStory, "--by", "checker", "--sha", "abcdef1");

    const result = run(
      "changes",
      builtStory,
      "--by",
      "reviewer",
      "--sha",
      "abcdef2",
    );

    expect(result.stderr).toBe("");
    expect(result.stdout).toBe(
      `changes asked on ${builtStory}: abcdef2 by reviewer\n`,
    );
    const changed = await source(builtStory);
    expect(changed).toContain("changes: abcdef2 reviewer\n");
    expect(changed).not.toContain("verified:");

    run("verified", builtStory, "--by", "checker", "--sha", "abcdef3");
    const verified = await source(builtStory);
    expect(verified).toContain("verified: abcdef3 checker\n");
    expect(verified).not.toContain("changes:");
  });

  it("answers with --json", () => {
    const result = run(
      "changes",
      builtStory,
      "--by",
      "reviewer",
      "--sha",
      "abcdef2",
      "--json",
    );
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      id: builtStory,
      sha: "abcdef2",
      verifier: "reviewer",
    });
  });

  it("needs --by", () => {
    expect(run("changes", builtStory).exitCode).toBe(2);
  });
});

describe("built on a todo and a debt", () => {
  it.each(["todos/010-plain", "debt/flaky-parser"])(
    "writes built into %s",
    async (id) => {
      const result = run("built", id, "--sha", "abcdef1");
      expect(result.stderr).toBe("");
      expect(await source(id)).toContain("built: abcdef1\n");
    },
  );
});

describe("built and verified refuse", () => {
  it.each([
    ["an epic", "release-1", /epic/],
    ["a feature", "release-1/010-alpha", /feature/],
    ["an unknown id", "release-1/999-missing", /does not list/],
  ])("%s with exit 1 and the reason", async (_, id, reason) => {
    const before = await source("release-1/010-alpha");
    for (const args of [
      ["built", id, "--sha", "abcdef1"],
      ["verified", id, "--by", "v", "--sha", "abcdef1"],
    ]) {
      const result = run(...args);
      expect(result.exitCode).toBe(1);
      expect(result.stderr).toMatch(reason);
    }
    expect(await source("release-1/010-alpha")).toBe(before);
  });

  it("a sha that is no commit hash", () => {
    const result = run("built", builtStory, "--sha", "HEAD; rm");
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(/sha/);
  });
});
