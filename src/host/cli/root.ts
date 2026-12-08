import { spawnSync } from "node:child_process";

/** The project root: the top folder of the git repository around `dir`. */
export function projectRootOf(dir: string): string {
  const result = spawnSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: dir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error !== undefined) {
    throw new Error(
      `Cannot run git to find the project root of ${dir}: ${result.error.message}. Install git or put it on the PATH.`,
      { cause: result.error },
    );
  }
  if (result.status !== 0) {
    throw new Error(
      `${dir} lies in no git repository, and the project root is the repository around it. Run the command inside the project's repository.`,
    );
  }
  return result.stdout.trim();
}
