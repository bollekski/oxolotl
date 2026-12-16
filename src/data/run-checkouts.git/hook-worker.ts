// Detached from the CLI so the result survives the caller. Only the configured command
// goes through the shell. The event is data, even when it contains shell syntax.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { open, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir)
  throw new Error("Missing action directory. Start hooks through a run.");
const { event, action } = JSON.parse(
  await readFile(join(dir, "action.json"), "utf8"),
);
const input = join(dir, "stdin");
const output = join(dir, "output");
await writeFile(input, `${JSON.stringify(event)}\n`);
const stdin = await open(input, "r");
const log = await open(output, "w");
// Only this worker needs the variable: with it, an Electron app the command starts would run as Node.
const { ELECTRON_RUN_AS_NODE: _, ...env } = process.env;
async function execute() {
  try {
    const child = spawn(action.command, {
      shell: true,
      env,
      stdio: [stdin.fd, log.fd, log.fd],
    });
    const [exitCode, signal] = await once(child, "close");
    if (exitCode === 0) return { status: "succeeded" };
    const text = await readFile(output, "utf8");
    return {
      status: "failed",
      exitCode,
      output: signal === null ? text : `${text}\nTerminated by ${signal}.`,
    };
  } catch (error) {
    if (!(error instanceof Error && "code" in error)) throw error;
    return { status: "failed", exitCode: null, output: error.message };
  } finally {
    await stdin.close();
    await log.close();
  }
}
const saved = await execute();
await writeFile(join(dir, "result.tmp"), JSON.stringify(saved));
await rename(join(dir, "result.tmp"), join(dir, "result.json"));
