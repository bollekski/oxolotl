import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over a copy of test/fixtures/basic, whose debt
// debt/flaky-parser is open, triggered on read and covers src/parser/**. Each test adds the
// debts it needs beside it.
let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
});

afterEach(async () => {
  await removeProject(project);
});

function debts(cwd: string, ...args: string[]) {
  const result = spawnSync("node", [cli, "debts", ...args], {
    cwd,
    encoding: "utf8",
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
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
  it("names each open read debt whose paths match, with title, size and body", () => {
    expect(
      JSON.parse(
        debts(project, "--path", "src/parser/lexer.ts", "--json").stdout,
      ),
    ).toEqual({
      schemaVersion: 1,
      path: "src/parser/lexer.ts",
      debts: [flakyParser],
    });
  });

  it("leaves out a paid debt, a debt without read and an accepted one", async () => {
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
    const output = JSON.parse(
      debts(project, "--path", "src/parser/lexer.ts", "--json").stdout,
    );
    expect(output.debts).toEqual([flakyParser]);
  });

  it("names no debt for a file no paths match", () => {
    expect(
      JSON.parse(debts(project, "--path", "docs/brief.md", "--json").stdout),
    ).toEqual({ schemaVersion: 1, path: "docs/brief.md", debts: [] });
  });

  it("takes the path relative to the working directory or absolute", async () => {
    await mkdir(join(project, "src/parser"), { recursive: true });
    const inParser = debts(
      join(project, "src/parser"),
      "--path",
      "lexer.ts",
      "--json",
    );
    const absolute = debts(
      project,
      "--path",
      join(project, "src/parser/lexer.ts"),
      "--json",
    );
    expect(JSON.parse(inParser.stdout).path).toBe("src/parser/lexer.ts");
    expect(JSON.parse(absolute.stdout).path).toBe("src/parser/lexer.ts");
  });

  it("exits 1 for a file outside the project", async () => {
    const outside = await mkdtemp(join(tmpdir(), "oxolotl-outside-"));
    const result = debts(project, "--path", join(outside, "a.ts"), "--json");
    await removeProject(outside);
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toMatch(/lies outside the project/);
  });

  it("exits 2 with the usage without --path", () => {
    const result = debts(project, "--json");
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toMatch(/^Usage: /);
  });
});

describe("debts --path", () => {
  it("prints each debt with id, size and title, the body indented", () => {
    expect(debts(project, "--path", "src/parser/lexer.ts").stdout).toBe(
      "debt/flaky-parser (M): Flaky parser\n  ## Damage\n  The parser drops the last line without a newline.\n\n  ## Exit\n  A test reads a file without a trailing newline.\n",
    );
  });
});
