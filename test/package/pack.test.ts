import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The files npm would publish. test/build-cli.ts has built dist/ freshly, so the listing skips
// prepack instead of building a second time while other tests run the CLI from dist/.
const root = join(import.meta.dirname, "../..");
const packed = JSON.parse(
  execSync("npm pack --dry-run --json --ignore-scripts", {
    cwd: root,
    encoding: "utf8",
  }),
) as [{ files: { path: string }[] }];
const paths = packed[0].files.map((entry) => entry.path);

describe("the npm package", () => {
  it.each([
    ["the CLI entry", "dist/host/cli/main.js"],
    ["the read hook", "dist/host/read-hooks/claude-code.js"],
    ["the CLI coach brief", "dist/logic/evolution/coach-brief.js"],
    ["the plugin coach brief", "src/logic/evolution/coach-brief.ts"],
    ["the plugin manifest", "orca-plugin.json"],
    ["the plugin worker", "src/host/plugin-worker/main.ts"],
    ["the plugin editor", "build/editor.ts"],
    ["the browser views", "build/browser.js"],
    ["the oxolotl skill", "skills/oxolotl/SKILL.md"],
  ])("carries %s", (_, path) => {
    expect(paths).toContain(path);
  });

  it("carries no tests and no fixtures", () => {
    expect(
      paths.filter((path) => path.startsWith("test/") || /fixture/i.test(path)),
    ).toEqual([]);
  });

  it("carries only files of dist/ that are built from a source under src/", () => {
    const withoutSource = paths
      .filter((path) => path.startsWith("dist/"))
      .filter(
        (path) =>
          !existsSync(
            join(root, path.replace(/^dist\//, "src/").replace(/\.js$/, ".ts")),
          ),
      );
    expect(withoutSource).toEqual([]);
  });
});
