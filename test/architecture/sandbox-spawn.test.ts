import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "../../src");

/**
 * A synchronous child process with a piped stdin fails with EPERM in an agent sandbox that
 * filters socket calls (Codex on Linux), so the agent has to leave the sandbox for every
 * oxo command. Each synchronous call in src/ therefore gives stdin as "ignore" or "inherit".
 */
describe("synchronous child processes in src/", () => {
  it("do not pipe stdin", () => {
    expect(pipedStdinCallsIn(src)).toEqual([]);
  });

  it.each([
    ['spawnSync("git", ["status"], { cwd, encoding: "utf8" });', 1],
    ['execFileSync("git", ["status"], { input: "x" });', 1],
    ['spawnSync("git", ["status"], { stdio: ["pipe", "pipe", "pipe"] });', 1],
    ['spawnSync("git", ["status"], { stdio: ["ignore", "pipe", "pipe"] });', 0],
    ['execFileSync("npm", ["run", "build"], { stdio: "inherit" });', 0],
  ])("counts %s as %i piped call", (code, count) => {
    expect(pipedStdinCallsOf("x.ts", code)).toHaveLength(count);
  });
});

function pipedStdinCallsIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
    .flatMap((entry) => {
      const path = join(entry.parentPath, entry.name);
      return pipedStdinCallsOf(relative(src, path), readFileSync(path, "utf8"));
    });
}

function pipedStdinCallsOf(file: string, code: string): string[] {
  const calls = [...code.matchAll(/\b(spawnSync|execFileSync|execSync)\(/g)];
  return calls
    .filter(
      (call) => !closesStdin(argumentsAt(code, call.index + call[0].length)),
    )
    .map(
      (call) =>
        `${file}:${lineAt(code, call.index)}: ${call[1]} pipes stdin. Pass stdio: ["ignore", "pipe", "pipe"], or "inherit" for stdin.`,
    );
}

function closesStdin(args: string): boolean {
  return (
    /stdio:\s*(\[\s*)?"(ignore|inherit)"/.test(args) && !/\binput:/.test(args)
  );
}

/** The text between the opening parenthesis at `start` and its closing one. */
function argumentsAt(code: string, start: number): string {
  let depth = 1;
  for (let i = start; i < code.length; i++) {
    if (code[i] === "(") depth++;
    if (code[i] === ")" && --depth === 0) return code.slice(start, i);
  }
  throw new Error(`Unclosed call at offset ${start}.`);
}

function lineAt(code: string, index: number): number {
  return code.slice(0, index).split("\n").length;
}
