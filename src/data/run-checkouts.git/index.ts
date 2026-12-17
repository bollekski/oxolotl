import {
  type Checkout,
  type FileChange,
  RunCheckoutError,
  type RunCheckouts,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";
import { mergeBranch } from "./merge.ts";
import { appendPoint, readPoints } from "./points.ts";
import { addCanaryTasks, readRecords, writeRecord } from "./records.ts";

export { recordBuildStart, startedRuns } from "./records.ts";

type GitRunCheckoutsSettings = {
  /** The project root: a checkout of a git repository. */
  projectDir: string;
};

export function createGitRunCheckouts({
  projectDir,
}: GitRunCheckoutsSettings): RunCheckouts {
  return {
    appendPoint: (point) => appendPoint(projectDir, point),
    pointsOf: (run) => readPoints(projectDir, run),
    current: () => currentCheckout(projectDir),
    uncommitted: (files) => uncommittedOf(projectDir, files),
    commit: commitFiles,
    fileAt: (commit, file) => fileAt(projectDir, commit, file),
    changedFiles: (from, to) => changedFiles(projectDir, from, to),
    fileChanges: (from, to, globs) => fileChanges(projectDir, from, to, globs),
    lastCommitOf: (file) => lastCommitOf(projectDir, file),
    isAncestor: (commit, of) => isAncestor(projectDir, commit, of),
    record: (run) => writeRecord(projectDir, run),
    recordCanaryTasks: async (runId, tasks) => {
      if (!(await readRecords(projectDir)).some((run) => run.runId === runId)) {
        throw new RunCheckoutError(
          `This clone holds no record of the run ${runId}, so it cannot note which version of a canary its new tasks got. Advance the run in the clone that started it.`,
        );
      }
      await addCanaryTasks(projectDir, runId, tasks);
    },
    recordOf: async (runId) =>
      (await readRecords(projectDir)).find((run) => run.runId === runId) ??
      null,
    records: () => readRecords(projectDir),
    merge: (base, branch) => mergeBranch(projectDir, base, branch),
  };
}

/**
 * Where the run's branch stands towards the branch it started from; `gone` once nobody can merge
 * it any more, because it was deleted.
 */
export async function runBranchState(
  projectDir: string,
  runId: string,
): Promise<"merged" | "unmerged" | "gone"> {
  const record = await createGitRunCheckouts({ projectDir }).recordOf(runId);
  if (record === null || record.branches === null) return "unmerged";
  const { base, run } = record.branches;
  const [baseTip, runTip] = await Promise.all([
    branchTip(projectDir, base),
    branchTip(projectDir, run),
  ]);
  if (runTip === null) return "gone";
  if (baseTip === null) return "unmerged";
  return (await isAncestor(projectDir, runTip, baseTip))
    ? "merged"
    : "unmerged";
}

/** The run branch can still carry verdicts the project checkout has not seen. */
export async function runBranchTip(projectDir: string, runId: string) {
  const record = await createGitRunCheckouts({ projectDir }).recordOf(runId);
  return record?.branches ? branchTip(projectDir, record.branches.run) : null;
}

/** Commit times of the recorded builds and verdicts available in this clone. */
export async function commitTimes(
  projectDir: string,
  revisions: Record<string, string>,
) {
  const commits = [
    ...new Set(
      Object.values(revisions).filter((sha) =>
        /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha),
      ),
    ),
  ];
  if (commits.length === 0) return {};
  const lines = await git(projectDir, [
    "log",
    "--no-walk",
    "--ignore-missing",
    "--format=%H %cI",
    ...commits,
    "--",
  ]);
  const times = new Map(
    lines
      .trim()
      .split("\n")
      .map((line) => line.split(" ") as [string, string]),
  );
  return Object.fromEntries(
    Object.entries(revisions).flatMap(([id, sha]) => {
      const time = times.get(sha);
      return time === undefined ? [] : [[id, time]];
    }),
  );
}

async function isAncestor(
  projectDir: string,
  commit: string,
  of: string,
): Promise<boolean> {
  // merge-base --is-ancestor exits 1 when the commit is outside the history of `of`.
  const { exit } = await gitOr(
    projectDir,
    ["merge-base", "--is-ancestor", commit, of],
    [1],
  );
  return exit === 0;
}

async function lastCommitOf(
  projectDir: string,
  file: string,
): Promise<string | null> {
  const commit = (
    await git(projectDir, ["log", "-1", "--format=%H", "--", file])
  ).trim();
  return commit === "" ? null : commit;
}

async function branchTip(
  projectDir: string,
  branch: string,
): Promise<string | null> {
  // rev-parse --verify --quiet exits 1 when the branch is absent.
  const { exit, stdout } = await gitOr(
    projectDir,
    ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`],
    [1],
  );
  return exit === 1 ? null : stdout.trim();
}

async function currentCheckout(projectDir: string): Promise<Checkout> {
  const path = (await git(projectDir, ["rev-parse", "--show-toplevel"])).trim();
  // symbolic-ref --quiet exits 1 for a detached HEAD.
  const head = await gitOr(
    projectDir,
    ["symbolic-ref", "--quiet", "--short", "HEAD"],
    [1],
  );
  if (head.exit === 1) {
    throw new RunCheckoutError(
      `${path} has no branch checked out (detached HEAD). Check out a branch, then start the run.`,
    );
  }
  return { path, branch: head.stdout.trim() };
}

async function uncommittedOf(
  projectDir: string,
  files: string[],
): Promise<string[]> {
  const status = await git(projectDir, [
    // Writes no refreshed index, so a repeated look never takes the lock from the user's git.
    "--no-optional-locks",
    "status",
    "--porcelain",
    "--null",
    "--no-renames",
    "--untracked-files=all",
    "--",
    ...files,
  ]);
  // Each entry is two status letters, a space and the path.
  return status
    .split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice(3));
}

async function fileAt(
  projectDir: string,
  commit: string,
  file: string,
): Promise<string | null> {
  const id = await commitId(projectDir, commit);
  // ls-tree reads the path relative to the folder and lists nothing for a missing file.
  const listed = await git(projectDir, [
    "ls-tree",
    "--name-only",
    id,
    "--",
    file,
  ]);
  if (listed.trim() === "") return null;
  return git(projectDir, ["show", `${id}:./${file}`]);
}

async function changedFiles(
  projectDir: string,
  from: string,
  to: string,
): Promise<string[]> {
  const [before, after] = await Promise.all([
    commitId(projectDir, from),
    commitId(projectDir, to),
  ]);
  const names = await git(projectDir, [
    "diff",
    "--name-only",
    "--no-renames",
    "--relative",
    "-z",
    before,
    after,
  ]);
  return names.split("\0").filter(Boolean);
}

async function fileChanges(
  projectDir: string,
  from: string,
  to: string,
  globs: string[],
): Promise<FileChange[]> {
  // Without a pathspec git compares every file, so no glob must mean no file.
  if (globs.length === 0) return [];
  const range = await Promise.all([
    commitId(projectDir, from),
    commitId(projectDir, to),
  ]);
  const diff = (format: string) =>
    git(projectDir, [
      "diff",
      format,
      "--no-renames",
      "--relative",
      "-z",
      ...range,
      "--",
      ...globs.map((glob) => `:(glob)${glob}`),
    ]);
  const [statuses, counts] = await Promise.all([
    diff("--name-status"),
    diff("--numstat"),
  ]);
  const lines = lineCountsOf(counts);
  return changeKindsOf(statuses)
    .map(({ file, change }) => ({
      file,
      change,
      ...(lines.get(file) ?? { removed: null, added: null }),
    }))
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
}

/** `--name-status -z` without renames: a status letter, then the path, each ended by NUL. */
function changeKindsOf(output: string): Pick<FileChange, "file" | "change">[] {
  const fields = output.split("\0").filter(Boolean);
  const kinds: Pick<FileChange, "file" | "change">[] = [];
  for (let index = 0; index + 1 < fields.length; index += 2) {
    const status = fields[index] as string;
    kinds.push({
      file: fields[index + 1] as string,
      change: status === "A" ? "added" : status === "D" ? "removed" : "changed",
    });
  }
  return kinds;
}

/** `--numstat -z` without renames: `added<TAB>removed<TAB>path` ended by NUL; `-` for binary. */
function lineCountsOf(
  output: string,
): Map<string, Pick<FileChange, "removed" | "added">> {
  return new Map(
    output
      .split("\0")
      .filter(Boolean)
      .map((record) => {
        const [added, removed, ...path] = record.split("\t");
        const count = (value: string | undefined) =>
          value === "-" || value === undefined ? null : Number(value);
        return [
          path.join("\t"),
          { removed: count(removed), added: count(added) },
        ];
      }),
  );
}

/** The commit's id; a RunCheckoutError names a commit the repository does not hold. */
async function commitId(projectDir: string, commit: string): Promise<string> {
  // rev-parse --verify --quiet exits 1 for an unknown object.
  const parsed = await gitOr(
    projectDir,
    ["rev-parse", "--verify", "--quiet", `${commit}^{commit}`],
    [1],
  );
  if (parsed.exit === 1) {
    throw new RunCheckoutError(
      `The repository at ${projectDir} holds no commit ${commit}. Fetch it, or record the build again with a commit of this repository.`,
    );
  }
  return parsed.stdout.trim();
}

async function commitFiles(
  folder: string,
  files: string[],
  message: string,
): Promise<void> {
  await git(folder, ["add", "--", ...files]);
  // diff --cached --quiet exits 1 for a difference.
  const staged = await gitOr(
    folder,
    ["diff", "--cached", "--quiet", "--", ...files],
    [1],
  );
  if (staged.exit === 0) return;
  await git(folder, [
    "commit",
    "--quiet",
    "--only",
    "-m",
    message,
    "--",
    ...files,
  ]);
}

export {
  type AgentHookWorker,
  actionsOf,
  agentHookReported,
  createRunHooks,
  readAgentAction,
  reportAgentHook,
  saveAgentResult,
  waitForHooks,
} from "./hooks.ts";
