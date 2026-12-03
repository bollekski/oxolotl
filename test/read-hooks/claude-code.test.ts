import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { gitProject, removeProject } from "../cli/project.ts";

// Runs the built read hook (test/build-cli.ts) as Claude Code does after a Read: the tool call as
// JSON on stdin. The project is a copy of test/fixtures/basic, whose debt debt/flaky-parser covers
// src/parser/**.
const hook = join(
  import.meta.dirname,
  "../../dist/host/read-hooks/claude-code.js",
);

let project: string;

beforeEach(async () => {
  project = await gitProject("basic");
  await mkdir(join(project, "src/parser"), { recursive: true });
  await writeFile(join(project, "src/parser/lexer.ts"), "");
});

afterEach(async () => {
  await removeProject(project);
});

function runHook(input: string) {
  const result = spawnSync("node", [hook], { input, encoding: "utf8" });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.status,
  };
}

const readOf = (file: string) =>
  JSON.stringify({
    hook_event_name: "PostToolUse",
    tool_name: "Read",
    tool_input: { file_path: file },
  });

describe("read hook for Claude Code", () => {
  it("returns the debts of a covered file as additionalContext", () => {
    const result = runHook(readOf(join(project, "src/parser/lexer.ts")));
    expect(result.exitCode).toBe(0);
    const output = JSON.parse(result.stdout);
    expect(output.hookSpecificOutput.hookEventName).toBe("PostToolUse");
    const context: string = output.hookSpecificOutput.additionalContext;
    expect(context).toContain("src/parser/lexer.ts");
    expect(context).toContain("## debt/flaky-parser: Flaky parser (size M)");
    expect(context).toContain(
      "The parser drops the last line without a newline.",
    );
  });

  it("prints nothing for a file no debt covers", () => {
    expect(runHook(readOf(join(project, "docs/brief.md")))).toMatchObject({
      exitCode: 0,
      stdout: "",
    });
  });

  it("exits 0 without context when the CLI fails", async () => {
    const outside = await mkdtemp(join(tmpdir(), "oxolotl-no-git-"));
    await writeFile(join(outside, "a.ts"), "");
    const result = runHook(readOf(join(outside, "a.ts")));
    await removeProject(outside);
    expect(result).toMatchObject({ exitCode: 0, stdout: "" });
    expect(result.stderr).toMatch(/debts exited 1/);
  });

  it("exits 0 without context on input it cannot read", () => {
    expect(runHook("not json")).toMatchObject({ exitCode: 0, stdout: "" });
    expect(runHook("{}")).toMatchObject({ exitCode: 0, stdout: "" });
  });
});
