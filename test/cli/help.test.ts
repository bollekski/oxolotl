import { describe, expect, it } from "vitest";
import { invokeCli } from "./invoke.ts";
import { fixtureProjects } from "./project.ts";

const project = fixtureProjects("basic");

function run(...args: string[]) {
  return invokeCli(project("basic"), args);
}

/** The commands the usage on a usage error lists, such as "todo add". */
function commandNames(usage: string): string[] {
  return usage
    .split("\n")
    .filter((line) => line.startsWith("Usage: oxo "))
    .map((line) => {
      const words = line.slice("Usage: oxo ".length).split(" ");
      const end = words.findIndex((word) => !/^[a-z]+$/.test(word));
      return words.slice(0, end === -1 ? words.length : end).join(" ");
    });
}

describe("--help", () => {
  it("lists every command without naming a runner for all help aliases", async () => {
    const usage = await run("frobnicate");
    expect(usage.exitCode).toBe(2);
    expect(usage.stderr).toMatch(/^Usage: /);
    const names = commandNames(usage.stderr);
    expect(names.length).toBeGreaterThan(0);
    for (const alias of ["--help", "-h", "help"]) {
      const result = await run(alias);
      expect(result.exitCode, alias).toBe(0);
      expect(result.stdout, alias).not.toMatch(/orca|herdr/i);
      for (const name of names) {
        expect(result.stdout, alias).toContain(`oxo ${name} `);
      }
    }
  });

  it("<command> --help prints only that command", async () => {
    const result = await run("status", "--help");
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("oxo status [--to-close] [--json]");
    expect(result.stdout).not.toContain("oxo migrate");
  });

  it.each([
    ["built", ["built", "REQ-1", "--help"]],
    ["debts", ["debts", "--path", "x", "--help"]],
    ["todo add", ["todo", "add", "-s", "me", "--help"]],
    ["verified", ["help", "verified"]],
  ])(
    "%s --help ignores the ids and option values around it",
    async (name, args) => {
      const result = await run(...args);
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain(`oxo ${name} `);
      expect(result.stdout).not.toContain("oxo migrate");
    },
  );

  it("shows the run start options", async () => {
    const result = await run("run", "start", "--help");
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain(
      "run start <id>... [--pipeline <name>] [--step <step>]... [--model <step>=<model>]... [--effort <step>=<effort>]... [--worktree | --no-worktree] [--parallel] [--json]",
    );
  });

  it("a command group prints each of its commands", async () => {
    const result = await run("todo", "--help");
    expect(result.exitCode).toBe(0);
    for (const name of ["todo add", "todo done", "todo list"]) {
      expect(result.stdout).toContain(`oxo ${name} `);
    }
  });

  it.each([
    [["frobnicate", "--help"]],
    [["todo", "frobnicate", "--help"]],
    [["run", "start"]],
    [["run", "start", "--step", "build"]],
    [["run", "merge"]],
    [["constructor"]],
    [["toString"]],
    [[]],
  ])("prints usage and exits 2 for %j", async (args) => {
    const result = await run(...args);
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toMatch(/^Usage: /);
  });
});
