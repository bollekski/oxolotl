import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a committed copy of a project in the rqm format.
let dir: string;
let head: string;

beforeEach(async () => {
  dir = await gitProject("rqm-legacy");
  await addDebtRuleLink(dir);
  head = commitAll(dir);
});
afterEach(async () => {
  await removeProject(dir);
});

/**
 * The link through which rqm loaded every debt as a rule file. It lives here, not in the
 * fixture, because a plugin's Git tree cannot hold a symlink.
 */
async function addDebtRuleLink(project: string): Promise<void> {
  await mkdir(join(project, ".claude/rules"), { recursive: true });
  await symlink("../../reqs/debt", join(project, ".claude/rules/debt"));
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args],
    { cwd, encoding: "utf8" },
  );
}

/** Commits everything and returns the commit. */
function commitAll(cwd: string): string {
  git(cwd, "add", "--all");
  git(cwd, "commit", "--quiet", "--allow-empty", "-m", "state");
  return git(cwd, "rev-parse", "HEAD").trim();
}

function run(cwd: string, ...args: string[]) {
  return spawnSync("node", [cli, ...args], { cwd, encoding: "utf8" });
}

function migrate(...options: string[]) {
  const result = run(dir, "migrate", ...options);
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  return result.stdout.replaceAll(head, "<HEAD>");
}

/** Every file of the project but .git, each under a line with its path. */
async function tree(root: string, folder = ""): Promise<string> {
  const entries = await readdir(join(root, folder), { withFileTypes: true });
  const parts = await Promise.all(
    entries
      .filter((entry) => entry.name !== ".git")
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .map(async (entry) => {
        const path = folder === "" ? entry.name : `${folder}/${entry.name}`;
        if (entry.isDirectory()) return tree(root, path);
        if (entry.isSymbolicLink()) return `=== ${path} (link)\n`;
        return `=== ${path}\n${await readFile(join(root, path), "utf8")}`;
      }),
  );
  return parts.join("").replaceAll(head, "<HEAD>");
}

describe("migrate", () => {
  it("lifts the project into the format of oxolotl", async () => {
    await expect(migrate()).toMatchFileSnapshot(
      "__snapshots__/migrate.rqm-legacy.txt",
    );
    await expect(await tree(dir)).toMatchFileSnapshot(
      "__snapshots__/migrate.rqm-legacy.tree.txt",
    );
  });

  it("leaves a tree that check accepts and status reads as verified and unmet", () => {
    migrate();
    const check = run(dir, "check", "--json");
    expect(JSON.parse(check.stdout).findings).toEqual([]);
    expect(check.status).toBe(0);
    const items = JSON.parse(run(dir, "status", "--json").stdout).items as {
      id: string;
      delivery: string | null;
      delivered: boolean | null;
      maturity: string | null;
      blocked: string[];
    }[];
    expect(
      items.find((item) => item.id === "release-1/010-archived"),
    ).toMatchObject({ delivered: true, maturity: "cut" });
    expect(
      items.find((item) => item.id === "release-1/020-shop")?.blocked,
    ).toEqual([]);
    const delivery = Object.fromEntries(
      items.map((item) => [item.id, item.delivery]),
    );
    expect(delivery).toMatchObject({
      "release-1/020-shop/010-finished": "built",
      "release-1/020-shop/020-started": "unmet",
      "release-1/020-shop/030-open": "open",
    });
  });

  it("with --dry-run names each change per file and writes nothing", async () => {
    const before = await tree(dir);
    const output = migrate("--dry-run", "--json");
    await expect(output).toMatchFileSnapshot(
      "__snapshots__/migrate.rqm-legacy.json",
    );
    expect(JSON.parse(output).files.length).toBeGreaterThan(0);
    expect(await tree(dir)).toBe(before);
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  it("changes nothing on a second run", () => {
    migrate();
    commitAll(dir);
    expect(JSON.parse(migrate("--json")).files).toEqual([]);
    expect(migrate()).toBe("Nothing to migrate.\n");
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  it("exits 1 with the reason when the project has uncommitted changes", async () => {
    await writeFile(join(dir, "reqs/release-1.md"), "changed\n");
    const result = run(dir, "migrate");
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /uncommitted changes, .*: reqs\/release-1\.md\./,
    );
    expect(git(dir, "status", "--porcelain")).toBe(" M reqs/release-1.md\n");
  });
});

describe("migrate over a worktree of this repository", () => {
  const repository = join(import.meta.dirname, "../..");
  let worktree: string;

  beforeEach(async () => {
    worktree = join(await mkdtemp(join(tmpdir(), "oxolotl-")), "worktree");
    git(repository, "worktree", "add", "--quiet", "--detach", worktree, "HEAD");
  });
  afterEach(async () => {
    git(repository, "worktree", "remove", "--force", worktree);
    await removeProject(join(worktree, ".."));
  });

  it("leaves a tree that check accepts", () => {
    const migrated = run(worktree, "migrate");
    expect(migrated.stderr).toBe("");
    expect(migrated.status).toBe(0);
    const check = run(worktree, "check", "--json");
    expect(
      JSON.parse(check.stdout).findings.filter(
        (finding: { severity: string }) => finding.severity === "error",
      ),
    ).toEqual([]);
    expect(check.status).toBe(0);
  });
});
