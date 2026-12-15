import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { invokeCli } from "./invoke.ts";
import { gitProject, removeProject } from "./project.ts";

let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function debts(cwd: string, ...args: string[]) {
  return invokeCli(cwd, ["debts", ...args]);
}

function addDebt(slug: string, frontmatter: string): Promise<void> {
  return writeFile(
    join(project, "reqs/debt", `${slug}.md`),
    `---\n${frontmatter}\n---\n# ${slug}\n`,
  );
}

const flakyParser = {
  id: "debt/flaky-parser",
  title: "Flaky parser",
  size: "M",
  body: "## Damage\nThe parser drops the last line without a newline.\n\n## Exit\nA test reads a file without a trailing newline.",
};

describe("debts --path --json", () => {
  it("names only open read debts whose paths match, with title, size and body", async () => {
    await addDebt(
      "paid-read",
      "trigger: [read]\npaths: [src/parser/**]\nstate: paid",
    );
    await addDebt(
      "plan-only",
      "trigger: [plan]\npaths: [src/parser/**]\nstate: open",
    );
    await addDebt(
      "accepted-read",
      "trigger: [read]\npaths: [src/parser/**]\nstate: accepted",
    );
    expect(
      JSON.parse(
        (await debts(project, "--path", "src/parser/lexer.ts", "--json"))
          .stdout,
      ),
    ).toEqual({
      schemaVersion: 1,
      path: "src/parser/lexer.ts",
      debts: [flakyParser],
    });
  });

  it("names no debt for a file no paths match", async () => {
    expect(
      JSON.parse(
        (await debts(project, "--path", "docs/brief.md", "--json")).stdout,
      ),
    ).toEqual({ schemaVersion: 1, path: "docs/brief.md", debts: [] });
  });

  it("takes the path relative to the working directory or absolute", async () => {
    await mkdir(join(project, "src/parser"), { recursive: true });
    const inParser = await debts(
      join(project, "src/parser"),
      "--path",
      "lexer.ts",
      "--json",
    );
    const absolute = await debts(
      project,
      "--path",
      join(project, "src/parser/lexer.ts"),
      "--json",
    );
    expect(JSON.parse(inParser.stdout).path).toBe("src/parser/lexer.ts");
    expect(JSON.parse(absolute.stdout).path).toBe("src/parser/lexer.ts");
  });

  it("takes a file that does not exist from a working directory behind a link", async () => {
    const folder = await mkdtemp(join(tmpdir(), "oxolotl-link-"));
    const link = join(folder, "project");
    try {
      await symlink(project, link, "junction");
      const { stdout } = await debts(link, "--path", "src/new.ts", "--json");
      expect(JSON.parse(stdout).path).toBe("src/new.ts");
    } finally {
      await removeProject(folder);
    }
  });

  it("refuses a file outside the project", async () => {
    const outside = await mkdtemp(join(tmpdir(), "oxolotl-outside-"));
    try {
      await expect(
        debts(project, "--path", join(outside, "a.ts"), "--json"),
      ).rejects.toThrow(/lies outside the project/);
    } finally {
      await removeProject(outside);
    }
  });

  it("exits 2 with the usage without --path", async () => {
    const result = await debts(project, "--json");
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toMatch(/^Usage: /);
  });
});

describe("debts --path", () => {
  it("prints each debt with id, size and title, the body indented", async () => {
    expect((await debts(project, "--path", "src/parser/lexer.ts")).stdout).toBe(
      "debt/flaky-parser (M): Flaky parser\n  ## Damage\n  The parser drops the last line without a newline.\n\n  ## Exit\n  A test reads a file without a trailing newline.\n",
    );
  });
});
