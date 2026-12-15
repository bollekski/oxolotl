import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The Git tree of a release tag. Orca's plugin catalog installs the tag's files as they are, so
// the tree holds only what the plugin and its catalog page need, plus the editor bundle, which
// main keeps out of Git. Prints the tree's id; run `npm run build:editor` first.

const root = join(import.meta.dirname, "..");

const releasedPaths = [
  // GitHub runs the workflow of a pushed tag from the tag's own commit.
  ".github/workflows/publish-npm.yml",
  "CONTRIBUTING.md",
  "LICENSE",
  "README.md",
  "assets",
  "docs/brand/logo.png",
  "docs/media/list.png",
  "docs/media/map.png",
  "docs/media/runs.png",
  "docs/terminal.md",
  "orca-plugin.json",
  // The CLI reads its version from it.
  "package.json",
  "skills",
  "src",
];

const editorBundle = "build/editor.ts";

/** Writes the release tree of HEAD into Git's object store and returns its id. */
export function writeReleaseTree(): string {
  const indexDir = mkdtempSync(join(tmpdir(), "oxolotl-release-"));
  const git = (args: string[], input?: string) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, GIT_INDEX_FILE: join(indexDir, "index") },
      input,
    });
  try {
    for (const path of releasedPaths) {
      const entries = git(["ls-tree", "-r", "HEAD", "--", path]);
      if (entries === "")
        throw new Error(
          `scripts/release-tree.ts: HEAD has no ${path}. Commit it or remove it from releasedPaths.`,
        );
      git(["update-index", "--add", "--index-info"], entries);
    }
    git(["add", "-f", editorBundle]);
    return git(["write-tree"]).trim();
  } finally {
    rmSync(indexDir, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(writeReleaseTree());
