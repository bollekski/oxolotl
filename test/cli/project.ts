import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterAll, beforeAll } from "vitest";
import { writeExecutable } from "../windows-launcher/index.ts";

// The CLI takes the git repository around its working directory as the project root, so each
// test runs it in a copy of a fixture that is a git repository of its own.
const root = join(import.meta.dirname, "../..");

/** The CLI as built by test/build-cli.ts. */
export const cli = join(root, "dist/host/cli/main.js");

/**
 * A fresh git repository in a temporary folder, holding a copy of the fixture if one is named. The
 * path is the one git names, as the CLI takes it: on Windows with `/` and without short names.
 */
export async function gitProject(fixture?: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "oxolotl-"));
  if (fixture !== undefined) {
    await cp(join(root, "test/fixtures", fixture), dir, { recursive: true });
  }
  execFileSync("git", ["init", "--quiet"], { cwd: dir });
  return gitRootOf(dir);
}

export function gitRootOf(dir: string): string {
  return execFileSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: dir,
    encoding: "utf8",
  }).trim();
}

/** PATH with these folders first. */
export function pathWith(...folders: string[]): string {
  return [...folders, process.env.PATH].join(delimiter);
}

export function projectBinPath(dir: string): string {
  return pathWith(join(dir, "bin"));
}

export async function stubAgentDiscovery(
  dir: string,
  discovery: string[] | { code: string; message: string } = ["claude"],
): Promise<void> {
  const found = Array.isArray(discovery);
  const answer = found
    ? { ok: true, result: { agents: discovery.map((id) => ({ id })) } }
    : { ok: false, error: discovery };
  const bin = join(dir, "bin");
  await mkdir(bin, { recursive: true });
  writeExecutable(
    join(bin, "orca"),
    `#!/usr/bin/env node
if (process.argv.slice(2).join(" ") !== "agent installed --json") {
  process.stderr.write("Unexpected runner command. Check the init test fixture.\\n");
  process.exit(2);
}
console.log(${JSON.stringify(JSON.stringify(answer))});
process.exitCode = ${found ? 0 : 1};
`,
  );
}

/** A step file's frontmatter keys and its brief. */
export type StepFile = {
  kind: "build" | "verify" | "fix";
  agent?: string;
  model?: string;
  effort?: string;
  brief: string;
};

/** Writes .oxolotl/steps/<id>.md for each step and .oxolotl/pipelines/<name>.json. */
export async function writePipeline(
  dir: string,
  steps: Record<string, StepFile>,
  pipeline: unknown,
  name = "default",
): Promise<void> {
  await mkdir(join(dir, ".oxolotl/steps"), { recursive: true });
  await mkdir(join(dir, ".oxolotl/pipelines"), { recursive: true });
  for (const [id, { brief, ...keys }] of Object.entries(steps)) {
    const head = Object.entries(keys).map(([key, value]) => `${key}: ${value}`);
    await writeFile(
      join(dir, ".oxolotl/steps", `${id}.md`),
      `---\n${head.join("\n")}\n---\n\n${brief}\n`,
    );
  }
  await writeFile(
    join(dir, ".oxolotl/pipelines", `${name}.json`),
    JSON.stringify(pipeline),
  );
}

export function removeProject(dir: string): Promise<void> {
  // Windows refuses while a process that just ended still holds the folder.
  return rm(dir, { recursive: true, force: true, maxRetries: 10 });
}

/**
 * Sets up one git project per fixture for the tests of the calling file and returns the folder
 * of a fixture's project.
 */
export function fixtureProjects(
  ...fixtures: string[]
): (fixture: string) => string {
  const dirs = new Map<string, string>();
  beforeAll(async () => {
    for (const fixture of fixtures)
      dirs.set(fixture, await gitProject(fixture));
  });
  afterAll(async () => {
    await Promise.all([...dirs.values()].map(removeProject));
  });
  return (fixture) => {
    const dir = dirs.get(fixture);
    if (dir === undefined) {
      throw new Error(
        `No project for fixture ${fixture}. Name it in fixtureProjects.`,
      );
    }
    return dir;
  };
}
