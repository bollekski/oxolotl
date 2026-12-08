#!/usr/bin/env node
// Read hook for Claude Code (docs/components.md, "Agent adapter"). Claude Code runs it after each
// successful Read (PostToolUse, matcher Read) with the tool call as JSON on stdin. The hook asks
// the CLI of the same install for the debts of the file read and returns them as
// hookSpecificOutput.additionalContext. Any failure leaves the read alone: it exits 0 without
// context and names the reason on stderr, which Claude Code keeps in its debug log.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";

type ReadDebt = {
  id: string;
  title: string;
  size: string | null;
  body: string;
};
type DebtsOutput = { path: string; debts: ReadDebt[] };

const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";
const cli = join(import.meta.dirname, `../cli/main.${extension}`);

/** The file of the Read call; throws when the input carries none. */
function fileReadBy(input: string): string {
  const call: unknown = JSON.parse(input);
  const file =
    typeof call === "object" && call !== null && "tool_input" in call
      ? (call.tool_input as { file_path?: unknown } | null)?.file_path
      : undefined;
  if (typeof file !== "string" || file === "") {
    throw new Error("the hook input has no tool_input.file_path");
  }
  return file;
}

/** Runs `debts --path` in the folder of the file, so the project is the repository around it. */
function debtsOf(file: string): DebtsOutput {
  const result = spawnSync(
    process.execPath,
    [cli, "debts", "--path", file, "--json"],
    { cwd: dirname(file), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  if (result.error !== undefined) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${cli} debts exited ${result.status}: ${result.stderr.trim()}`,
    );
  }
  return JSON.parse(result.stdout) as DebtsOutput;
}

function contextOf({ path, debts }: DebtsOutput): string {
  const blocks = debts.map(
    (debt) =>
      `## ${debt.id}: ${debt.title} (size ${debt.size ?? "unknown"})\n\n${debt.body}`,
  );
  return [
    `Known debts of ${path}. Keep them in mind while you work on this file; pay a small one along the way.`,
    ...blocks,
  ].join("\n\n");
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const output = debtsOf(fileReadBy(await readStdin()));
  if (output.debts.length === 0) return;
  process.stdout.write(
    `${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: contextOf(output),
      },
    })}\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(
    `read hook: no debts added, the read goes on: ${error instanceof Error ? error.message : String(error)}\n`,
  );
});
