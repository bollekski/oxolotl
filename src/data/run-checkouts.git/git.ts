import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { RunCheckoutError } from "../run-checkouts.contract/index.ts";

const run = promisify(execFile);

/** The output of git in the folder; any exit but 0 is a RunCheckoutError. */
export async function git(folder: string, args: string[]): Promise<string> {
  return (await gitOr(folder, args, [])).stdout;
}

/**
 * The exit code and output of git in the folder, for the exits in `expected` beside 0; any other
 * is a RunCheckoutError.
 */
export async function gitOr(
  folder: string,
  args: string[],
  expected: number[],
): Promise<{ exit: number; stdout: string }> {
  try {
    const { stdout } = await run("git", args, { cwd: folder });
    return { exit: 0, stdout };
  } catch (error) {
    const { code, stdout } = failureOf(error);
    if (typeof code === "number" && expected.includes(code)) {
      return { exit: code, stdout };
    }
    throw failed(folder, args, error);
  }
}

function failed(
  folder: string,
  args: string[],
  error: unknown,
): RunCheckoutError {
  const { stderr, stdout } = failureOf(error);
  const reason =
    stderr.trim() ||
    stdout.trim() ||
    (error instanceof Error ? error.message : String(error));
  return new RunCheckoutError(
    `git ${args.join(" ")} failed in ${folder}: ${reason}. Fix what git names, then try again.`,
    { cause: error },
  );
}

function failureOf(error: unknown) {
  const failure =
    typeof error === "object" && error !== null
      ? (error as { code?: unknown; stdout?: unknown; stderr?: unknown })
      : {};
  return {
    code: failure.code,
    stdout: String(failure.stdout ?? ""),
    stderr: String(failure.stderr ?? ""),
  };
}
