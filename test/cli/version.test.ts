import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli } from "./project.ts";

// The version comes from package.json, both in the build and in the sources run directly.
const root = join(import.meta.dirname, "../..");
const { version } = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
) as { version: string };

describe("--version", () => {
  it.each([
    ["the build", cli],
    ["the sources", join(root, "src/host/cli/main.ts")],
  ])("prints the version of %s and exits 0", (_, entry) => {
    const result = spawnSync("node", [entry, "--version"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(`${version}\n`);
  });
});
