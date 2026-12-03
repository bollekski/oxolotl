import {
  type BranchMerge,
  RunCheckoutError,
} from "../run-checkouts.contract/index.ts";
import { git, gitOr } from "./git.ts";

export async function mergeBranch(
  folder: string,
  base: string,
  branch: string,
): Promise<BranchMerge> {
  const target = await checkoutOf(folder, base);
  if (await isMerging(target)) {
    throw new RunCheckoutError(
      `A merge is in progress in ${target}. Finish it or abort it with git merge --abort, then merge the run again.`,
    );
  }
  // merge-tree joins the branches without touching the checkout; it exits 1 on a conflict.
  const trial = await gitOr(
    target,
    [
      "merge-tree",
      "--write-tree",
      "--name-only",
      "--no-messages",
      `refs/heads/${base}`,
      `refs/heads/${branch}`,
    ],
    [1],
  );
  if (trial.exit === 1) {
    // The first line names the tree merge-tree wrote.
    const files = trial.stdout.split("\n").slice(1).filter(Boolean);
    return { outcome: "conflict", files };
  }
  try {
    await git(target, ["merge", "--no-edit", branch]);
  } catch (error) {
    // A hook can stop the merge after it began; leave the branch as it was.
    if (await isMerging(target)) await git(target, ["merge", "--abort"]);
    throw error;
  }
  return {
    outcome: "merged",
    commit: (await git(target, ["rev-parse", "HEAD"])).trim(),
  };
}

/** The folder of the checkout that has the branch checked out. */
async function checkoutOf(folder: string, branch: string): Promise<string> {
  const listed = await git(folder, ["worktree", "list", "--porcelain"]);
  const found = listed
    .split("\n\n")
    .map((block) => block.split("\n"))
    .find((lines) => lines.includes(`branch refs/heads/${branch}`))
    ?.find((line) => line.startsWith("worktree "));
  if (found === undefined) {
    throw new RunCheckoutError(
      `No checkout has the branch ${branch} checked out, so there is nowhere to merge into it. Check it out, then merge the run again.`,
    );
  }
  return found.slice("worktree ".length);
}

async function isMerging(folder: string): Promise<boolean> {
  // rev-parse --verify --quiet exits 1 when the ref does not exist.
  const { exit } = await gitOr(
    folder,
    ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"],
    [1],
  );
  return exit === 0;
}
