import { spawnSync } from "node:child_process";
import { WorkStoreError } from "../work-store.contract/index.ts";

export function connect(projectDir: string): {
  repository: string;
  token: string;
} {
  return { repository: repositoryOf(projectDir), token: tokenOf(projectDir) };
}

function repositoryOf(cwd: string): string {
  const origin = spawnSync("git", ["remote", "get-url", "origin"], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, LC_ALL: "C" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const remote = origin.stdout?.trim();
  if (
    origin.status === 2 &&
    /No such remote ['"]?origin/i.test(origin.stderr)
  ) {
    throw new WorkStoreError(
      `${cwd}: missing GitHub remote origin. Run git remote add origin https://github.com/OWNER/REPO.git.`,
    );
  }
  if (origin.status !== 0 || origin.error) {
    throw new WorkStoreError(
      `${cwd}: git remote get-url origin failed. Check the repository and run git remote -v.`,
      { cause: origin.error ?? origin.stderr },
    );
  }
  const match =
    /^(?:https?:\/\/(?:[^/@\s]+@)?github\.com\/|ssh:\/\/git@github\.com(?::\d+)?\/|git@github\.com:)([\w.-]+)\/([\w.-]+?)\/?$/i.exec(
      remote ?? "",
    );
  const owner = match?.[1];
  const repo = match?.[2]?.replace(/\.git$/i, "");
  if (
    !owner ||
    !repo ||
    [owner, repo].some((segment) => segment === "." || segment === "..")
  ) {
    const safeRemote = remote?.replace(/(:\/\/)[^/@\s]+@/, "$1[credentials]@");
    throw new WorkStoreError(
      `${cwd}: remote origin (${JSON.stringify(safeRemote)}) is not a GitHub remote with owner/repository on github.com. Run git remote set-url origin https://github.com/OWNER/REPO.git.`,
    );
  }
  return `${owner}/${repo}`;
}

function tokenOf(cwd: string): string {
  const explicit = process.env.GITHUB_TOKEN?.trim();
  if (explicit) return explicit;
  const login = spawnSync("gh", ["auth", "token", "--hostname", "github.com"], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GITHUB_TOKEN: undefined },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const token = login.stdout?.trim();
  if (login.status === 0 && token) return token;
  if (
    login.error &&
    !("code" in login.error && login.error.code === "ENOENT")
  ) {
    throw new WorkStoreError(
      `${cwd}: gh auth token could not run. Check the GitHub CLI or set GITHUB_TOKEN.`,
      { cause: login.error },
    );
  }
  const install = login.error ? "Install the GitHub CLI, then " : "";
  throw new WorkStoreError(
    `${cwd}: GitHub authentication is unavailable. ${install}run gh auth login or set GITHUB_TOKEN with access to the repository.`,
    {
      cause: login.error,
    },
  );
}
