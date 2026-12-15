import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { writeReleaseTree } from "../../scripts/release-tree.ts";

const root = join(import.meta.dirname, "../..");
const scratch = mkdtempSync(join(tmpdir(), "oxolotl-release-test-"));
const installed = join(scratch, "plugin");
let paths: string[];

// Lays the tree out as files, the way Orca installs the tag.
beforeAll(() => {
  const tree = writeReleaseTree();
  const git = (...args: string[]) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, GIT_INDEX_FILE: join(scratch, "index") },
    });
  paths = git("ls-tree", "-r", "--name-only", tree).trim().split("\n");
  git("read-tree", tree);
  git(
    "checkout-index",
    "--all",
    `--prefix=${installed.replaceAll("\\", "/")}/`,
  );
});

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

it("leaves the files for working on oxolotl out", () => {
  expect(
    paths.filter((path) =>
      /^(test|reqs|scripts|\.oxolotl|\.claude|docs\/(adr|architecture|designs|yt))\//.test(
        path,
      ),
    ),
  ).toEqual([]);
});

it("carries every file the README links to", () => {
  const readme = readFileSync(join(installed, "README.md"), "utf8");
  const targets = [...readme.matchAll(/\]\(([^)#]+)|src="([^"]+)"/g)]
    .map(([, link, image]) => link ?? image)
    .filter((target) => target !== undefined && !/^https?:/.test(target));
  expect(targets).toContain("docs/brand/logo.png");
  expect(targets.filter((target) => !paths.includes(target ?? ""))).toEqual([]);
});

it("carries every file the plugin manifest names", () => {
  const manifest = JSON.parse(
    readFileSync(join(installed, "orca-plugin.json"), "utf8"),
  );
  const named = [
    manifest.main,
    manifest.icon,
    manifest.cover.path,
    ...manifest.screenshots.map((shot: { path: string }) => shot.path),
    ...manifest.contributes.customEditors.map(
      (editor: { entry: string }) => editor.entry,
    ),
  ];
  expect(named).toContain("build/editor.ts");
  expect(named.filter((path) => !paths.includes(path))).toEqual([]);
});

it("carries the workflow that the pushed tag starts", () => {
  expect(paths).toContain(".github/workflows/publish-npm.yml");
});

it("runs the CLI from its sources", () => {
  const { version } = JSON.parse(
    readFileSync(join(root, "package.json"), "utf8"),
  );
  const printed = execFileSync(
    process.execPath,
    [join(installed, "src/host/cli/main.ts"), "--version"],
    { encoding: "utf8" },
  );
  expect(printed.trim()).toBe(version);
});
