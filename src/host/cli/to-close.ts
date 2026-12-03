import { execFileSync } from "node:child_process";

type Delivery = { id: string; title: string; sha: string };

export function deliveriesOnBranch(
  dir: string,
  branch: string,
  candidates: Delivery[],
) {
  const base = `refs/remotes/origin/${branch}`;
  let commits: string[];
  try {
    commits = execFileSync("git", ["rev-list", "HEAD", `^${base}`], {
      cwd: dir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
      .trim()
      .split("\n");
  } catch (cause) {
    throw new Error(
      `${dir}: git could not compare HEAD with ${base}. Fetch origin and check the default branch and the current checkout.`,
      { cause },
    );
  }
  return candidates.filter(({ sha }) =>
    commits.some((commit) => commit.startsWith(sha)),
  );
}

export function renderToClose(items: Delivery[], json: boolean): string {
  if (json) return `${JSON.stringify({ schemaVersion: 1, items }, null, 2)}\n`;
  return items.length === 0
    ? ""
    : `${items.map(({ id }) => `Closes ${id}`).join("\n")}\n`;
}
