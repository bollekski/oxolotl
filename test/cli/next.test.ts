import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects } from "./project.ts";

// Runs the built CLI (test/build-cli.ts) over fixture projects, the highest seam of the work core.
const project = fixtureProjects("basic");

function next(fixture: string, ...options: string[]): string {
  return execFileSync("node", [cli, "next", ...options], {
    cwd: project(fixture),
    encoding: "utf8",
  });
}

describe("next --json", () => {
  it("matches the snapshot of schema version 2", async () => {
    await expect(next("basic", "--json")).toMatchFileSnapshot(
      "__snapshots__/next.basic.json",
    );
  });
});

describe("next", () => {
  it("prints one line per unit of the frontier", async () => {
    await expect(next("basic")).toMatchFileSnapshot(
      "__snapshots__/next.basic.txt",
    );
  });
});
