import { type ExecFileException, execFile, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { RunnerError } from "../runner.contract/index.ts";

// herdr-core's CLI `hc` (docs/herdr-facts.md). Every call answers JSON; a refusal answers
// `{"error": {"kind", "message", "hint"}}` with a non-zero exit code.

/** Calls `hc` with the arguments and answers its parsed JSON. */
export type Hc = (args: string[]) => Promise<unknown>;

/** hc refused the call; `kind` is hc's own name for the reason, such as `not_found`. */
export class HcRefusal extends RunnerError {
  readonly exitCode: number | null;

  constructor(kind: string, exitCode: number | null, message: string) {
    super(kind, message);
    this.name = "HcRefusal";
    this.exitCode = exitCode;
  }
}

/** Runs `hc` with the arguments and hands `heard` each line it prints; resolves when it ends. */
export type HcLines = (
  args: string[],
  heard: (line: string) => void,
) => Promise<void>;

export function hcCli(cli: string): Hc {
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

export function hcLines(cli: string): HcLines {
  return (args, heard) =>
    new Promise((resolve, reject) => {
      const child = spawn(cli, args, { stdio: ["ignore", "pipe", "pipe"] });
      let said = "";
      child.stderr.on("data", (chunk) => {
        said += String(chunk);
      });
      createInterface({ input: child.stdout }).on("line", heard);
      child.once("error", (error: Error & { code?: unknown }) =>
        reject(error.code === "ENOENT" ? notFound(cli, error) : error),
      );
      child.once("close", (code) => {
        if (code === 0) return resolve();
        reject(
          new Error(
            `${cli} ${args.join(" ")} ended with exit code ${code}: ${said.trim()}`,
          ),
        );
      });
    });
}

function notFound(cli: string, error: Error): RunnerError {
  return new RunnerError(
    "runner_unavailable",
    `herdr-core's CLI ${cli} was not found. Run the command in a terminal of the herdr app, where ${cli} is on PATH.`,
    { cause: error },
  );
}

function answerOf(
  cli: string,
  args: string[],
  error: ExecFileException | null,
  stdout: string,
  stderr: string,
): unknown {
  // The program and prompt after `--` of `hc run` stay out of every message, so none of them
  // may carry `error.message`, which holds the whole command line.
  const shown = args.includes("--") ? args.slice(0, args.indexOf("--")) : args;
  const command = ["hc", ...shown].join(" ");
  if (error !== null && error.code === "ENOENT") throw notFound(cli, error);
  const answer = parsed(stdout);
  const refusal = isRecord(answer) ? answer.error : undefined;
  const exitCode = typeof error?.code === "number" ? error.code : null;
  // A refusal that names no kind says only why.
  if (typeof refusal === "string")
    throw new HcRefusal("refused", exitCode, `${command} failed: ${refusal}`);
  if (isRecord(refusal) && typeof refusal.kind === "string") {
    const hint = typeof refusal.hint === "string" ? ` (${refusal.hint})` : "";
    throw new HcRefusal(
      refusal.kind,
      exitCode,
      `${command} failed with ${refusal.kind}: ${String(refusal.message)}${hint}`,
    );
  }
  if (error === null && answer !== undefined) return answer;
  throw new RunnerError(
    "runner_answer_unreadable",
    `${command} answered no JSON${error === null ? "" : ` (${endingOf(error)})`}: ${stderr.trim() || stdout.trim()}. Check that ${cli} is herdr-core's CLI; docs/herdr-facts.md names the measured answers.`,
  );
}

/** How a failed process ended: its exit code, else the signal or the system's error code. */
function endingOf(error: ExecFileException): string {
  if (typeof error.code === "number") return `exit code ${error.code}`;
  return String(error.signal ?? error.code);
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

/** The string at the key of hc's answer; throws when the answer changed. */
export function stringAt(
  answer: unknown,
  key: string,
  command: string,
): string {
  const value = isRecord(answer) ? answer[key] : undefined;
  if (typeof value !== "string") throw changedAnswer(command, key);
  return value;
}

export function changedAnswer(command: string, key: string): Error {
  return new Error(
    `hc ${command} answered without ${key}. Its answer changed; measure it again for docs/herdr-facts.md.`,
  );
}
