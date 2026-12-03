import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) with arguments it does not know.
const project = fixtureProjects("basic");

function run(...args: string[]) {
  return spawnSync("node", [cli, ...args], {
    cwd: project("basic"),
    encoding: "utf8",
  });
}

describe("an unknown command", () => {
  it.each(["frobnicate", "constructor", "toString"])(
    "%s prints the usage and exits 2",
    (name) => {
      const result = run(name);
      expect(result.status).toBe(2);
      expect(result.stderr).toMatch(/^Usage: /);
    },
  );
});
