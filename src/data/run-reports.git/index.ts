import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { runReportOf } from "../../cross-cutting/product.model/index.ts";
import {
  RunReportError,
  type RunReports,
  type SavedRunReport,
} from "../run-reports.contract/index.ts";

// Run reports as Markdown files under the config folder, committed with git. An item id with `/`
// yields subfolders (docs/components.md, "Product name").

type GitRunReportsSettings = {
  /** The project root: the worktree of the run, whose branch takes the commit. */
  projectDir: string;
};

const run = promisify(execFile);

export function createGitRunReports(
  settings: GitRunReportsSettings,
): RunReports {
  return {
    load: (item) => loadReport(settings.projectDir, item),
    save: (item, report) => saveReport(settings.projectDir, item, report),
  };
}

async function loadReport(
  projectDir: string,
  item: string,
): Promise<string | null> {
  const path = join(projectDir, runReportOf(item));
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw new RunReportError(
      `Cannot read the run report ${path}: ${messageOf(error)}. Check that the file is readable.`,
      { cause: error },
    );
  }
}

async function saveReport(
  projectDir: string,
  item: string,
  report: string,
): Promise<SavedRunReport> {
  const file = runReportOf(item);
  const path = join(projectDir, file);
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, report);
  } catch (error) {
    throw new RunReportError(
      `Cannot write the run report ${path}: ${messageOf(error)}. Check that the folder is writable.`,
      { cause: error },
    );
  }
  const git = (...args: string[]) => gitIn(projectDir, args);
  await git("add", "--", file);
  if (await stagedChange(projectDir, file)) {
    await git(
      "commit",
      "--quiet",
      "--only",
      "-m",
      `Record the end report of ${item}`,
      "--",
      file,
    );
  }
  return {
    file,
    commit: (await git("log", "-1", "--format=%H", "--", file)).trim(),
  };
}

/** Whether the index holds a change of the file against HEAD. */
async function stagedChange(
  projectDir: string,
  file: string,
): Promise<boolean> {
  const args = ["diff", "--cached", "--quiet", "--", file];
  return run("git", args, { cwd: projectDir }).then(
    () => false,
    (error: unknown) => {
      // git diff --quiet exits 1 for a difference; any other exit is a failure.
      if (isExit(error, 1)) return true;
      throw failed(projectDir, args, error);
    },
  );
}

async function gitIn(projectDir: string, args: string[]): Promise<string> {
  try {
    return (await run("git", args, { cwd: projectDir })).stdout;
  } catch (error) {
    throw failed(projectDir, args, error);
  }
}

function failed(
  projectDir: string,
  args: string[],
  error: unknown,
): RunReportError {
  const stderr =
    typeof error === "object" && error !== null && "stderr" in error
      ? String(error.stderr).trim()
      : "";
  return new RunReportError(
    `git ${args.join(" ")} failed in ${projectDir}: ${stderr || messageOf(error)}. Run the command in the run's worktree, a git repository with a committer identity.`,
    { cause: error },
  );
}

function isExit(error: unknown, code: number): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
