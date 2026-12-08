import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) and reads its help.
const project = fixtureProjects("basic");

function run(...args: string[]) {
  return spawnSync("node", [cli, ...args], {
    cwd: project("basic"),
    encoding: "utf8",
  });
}

/** The commands the usage on a usage error lists, such as "todo add". */
function commandNames(): string[] {
  return run("frobnicate")
    .stderr.split("\n")
    .filter((line) => line.startsWith("Usage: oxo "))
    .map((line) => {
      const words = line.slice("Usage: oxo ".length).split(" ");
      const end = words.findIndex((word) => !/^[a-z]+$/.test(word));
      return words.slice(0, end === -1 ? words.length : end).join(" ");
    });
}

describe("--help", () => {
  it.each([["--help"], ["-h"], ["help"]])(
    "%s prints the overview with every command and exits 0",
    (...args) => {
      const result = run(...args.flat());
      expect(result.status).toBe(0);
      for (const name of commandNames()) {
        expect(result.stdout).toContain(`oxo ${name} `);
      }
    },
  );

  it("--help, which holds every command's summary, names no runner product", () => {
    expect(
      run("--help")
        .stdout.split("\n")
        .filter((line) => /orca|herdr/i.test(line)),
    ).toEqual([]);
  });

  it("<command> --help prints only that command", () => {
    const result = run("status", "--help");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("oxo status [--to-close] [--json]");
    expect(result.stdout).not.toContain("oxo migrate");
  });

  it.each([
    ["built", ["built", "REQ-1", "--help"]],
    ["debts", ["debts", "--path", "x", "--help"]],
    ["todo add", ["todo", "add", "-s", "me", "--help"]],
    ["verified", ["help", "verified"]],
  ])("%s --help ignores the ids and option values around it", (name, args) => {
    const result = run(...args);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`oxo ${name} `);
    expect(result.stdout).not.toContain("oxo migrate");
  });

  it("a command group prints each of its commands", () => {
    const result = run("todo", "--help");
    expect(result.status).toBe(0);
    for (const name of ["todo add", "todo done", "todo list"]) {
      expect(result.stdout).toContain(`oxo ${name} `);
    }
  });

  it.each([[["frobnicate", "--help"]], [["todo", "frobnicate", "--help"]]])(
    "an unknown command with --help is a usage error: %j",
    (args) => {
      const result = run(...args);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/^Usage: /);
    },
  );

  it("no arguments is a usage error", () => {
    const result = run();
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/^Usage: /);
  });
});
