import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { delimiter, join } from "node:path";
import { expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

it("launches a separate companion for the calling terminal and project findings", async () => {
  const project = await gitProject();
  const log = join(project, "runner.log");
  const runner = join(import.meta.dirname, "../fake-orca");
  try {
    const result = spawnSync(
      process.execPath,
      [cli, "companion", "--agent", "codex", "--json"],
      {
        cwd: project,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: [runner, process.env.PATH].join(delimiter),
          HC_TERMINAL_ID: "",
          ORCA_TERMINAL_HANDLE: "term_operator",
          FAKE_ORCA_LOG: log,
        },
      },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      terminal: "term_2",
    });
    const calls = (await readFile(log, "utf8")).trim().split("\n");
    const args = calls.map((call) => JSON.parse(call).args as string[]);
    const launches = args.filter(
      ([command, action]) => command === "agent" && action === "launch",
    );
    expect(launches).toHaveLength(1);
    expect(launches[0]).toContain(`path:${project}`);
    expect(launches[0]).toContain("codex");
    const prompt = launches[0]?.[launches[0].indexOf("--prompt") + 1];
    expect(prompt).toContain('--session "term_operator"');
    expect(prompt).toContain('--findings ".companion/findings.md"');
  } finally {
    await removeProject(project);
  }
});
