// The CLI of the herdr app (`herdr-app`) as the host binding calls it:
// each call answers one JSON value, a refusal an `error` field and a non-zero exit code
// (docs/herdr-facts.md).
import { execFile } from "node:child_process";
import { cliName } from "../../cross-cutting/product.model/index.ts";

/** Calls the CLI with the arguments and answers its parsed JSON. */
export type CliJson = (args: string[]) => Promise<unknown>;

/**
 * herdr refused the call and said why. `code` is hc's name of the reason, or `refused` for the
 * app, which names none; the views show `message` as the host's refusal.
 */
export class HerdrRefusal extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "HerdrRefusal";
    this.code = code;
  }
}

/** No window of the app answers: it is closed, or the app's CLI is missing. Nothing ran. */
export class HerdrWindowUnreachable extends Error {
  override readonly name = "HerdrWindowUnreachable";
}

export function cliJson(cli: string): CliJson {
  return (args) =>
    new Promise((resolve, reject) => {
      execFile(
        cli,
        args,
        { maxBuffer: 16 * 1024 * 1024 },
        (error, stdout, stderr) => {
          try {
            resolve(answerOf(cli, args, error, stdout, stderr));
          } catch (failure) {
            reject(failure);
          }
        },
      );
    });
}

function answerOf(
  cli: string,
  args: string[],
  error: (Error & { code?: unknown }) | null,
  stdout: string,
  stderr: string,
): unknown {
  const unreachable =
    error === null ? null : windowUnreachable(cli, error, stderr);
  if (unreachable !== null) throw unreachable;
  const answer = parsed(stdout);
  const refusal = isRecord(answer) ? answer.error : undefined;
  const command = `${cli} ${args.join(" ")}`;
  if (typeof refusal === "string")
    throw new HerdrRefusal("refused", `${command} failed: ${refusal}`);
  if (isRecord(refusal) && typeof refusal.kind === "string")
    throw new HerdrRefusal(
      refusal.kind,
      `${command} failed with ${refusal.kind}: ${String(refusal.message)}`,
    );
  if (error === null && answer !== undefined) return answer;
  throw new Error(
    `${command} answered no JSON${error === null ? "" : ` (${error.message})`}: ${stderr.trim() || stdout.trim()}. docs/herdr-facts.md names the measured answers; measure them again.`,
  );
}

function windowUnreachable(
  cli: string,
  error: Error & { code?: unknown },
  stderr: string,
): HerdrWindowUnreachable | null {
  if (stderr.includes("no Herdr window"))
    return new HerdrWindowUnreachable(
      `${stderr.trim()}. Open the herdr app and try again.`,
      { cause: error },
    );
  if (error.code !== "ENOENT") return null;
  return new HerdrWindowUnreachable(
    `${cli} was not found on PATH. Run ${cliName} ui in a terminal of the herdr app, where ${cli} is on PATH.`,
    { cause: error },
  );
}

function parsed(stdout: string): unknown {
  try {
    return JSON.parse(stdout);
  } catch {
    return undefined;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** herdr's answer lacks what the binding reads: its format changed. */
export function changedAnswer(command: string, what: string): Error {
  return new Error(
    `${command} answered without ${what}. Its answer changed; measure it again for docs/herdr-facts.md.`,
  );
}
