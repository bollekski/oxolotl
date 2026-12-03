import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "../..");

// Git modes of entries that Orca's plugin catalog refuses: symlinks and submodules.
const refusedModes = new Set(["120000", "160000"]);

describe("plugin Git tree", () => {
  it("holds no symlink and no submodule, which Orca's plugin catalog refuses", () => {
    const entries = execFileSync("git", ["ls-files", "--stage"], {
      cwd: root,
      encoding: "utf8",
    })
      .split("\n")
      .flatMap((line) => {
        const [, mode, path] = line.match(/^(\d+) \S+ \d+\t(.*)$/) ?? [];
        return mode !== undefined && refusedModes.has(mode) ? [path] : [];
      });
    expect(entries).toEqual([]);
  });
});
