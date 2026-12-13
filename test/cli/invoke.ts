import { Readable } from "node:stream";
import { expect, vi } from "vitest";
import { runCli } from "../../src/host/cli/main.ts";

/** For sequential tests in one worker. The executable alone formats rejected commands. */
export async function invokeCli(cwd: string, args: string[], input = "") {
  const stdin = Object.getOwnPropertyDescriptor(process, "stdin");
  if (!stdin)
    throw new Error(
      "Cannot replace process.stdin in this worker. Run the CLI in a subprocess.",
    );
  const directory = vi.spyOn(process, "cwd").mockReturnValue(cwd);
  const stdout = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
  try {
    Object.defineProperty(process, "stdin", {
      configurable: true,
      value: Readable.from([Buffer.from(input)]),
    });
    const exitCode = await runCli(args);
    return {
      exitCode,
      stdout: stdout.mock.calls.map(([chunk]) => String(chunk)).join(""),
      stderr: stderr.mock.calls.map(([chunk]) => String(chunk)).join(""),
    };
  } finally {
    Object.defineProperty(process, "stdin", stdin);
    stderr.mockRestore();
    stdout.mockRestore();
    directory.mockRestore();
  }
}

export async function invokeJson(cwd: string, args: string[], input?: string) {
  const result = await invokeCli(cwd, [...args, "--json"], input);
  expect(result.exitCode, result.stderr).toBe(0);
  return JSON.parse(result.stdout);
}
