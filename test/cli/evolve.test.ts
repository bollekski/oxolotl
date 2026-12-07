import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { settingsJson, writeContextFile } from "../settings-file.ts";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI with test/fake-orca first on PATH, as `orca` is in an Orca terminal.
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");

async function evolveIn(evolution: unknown) {
  const dir = await gitProject("basic");
  const log = join(dir, "orca.log");
  try {
    await writeContextFile(dir, settingsJson({ evolution }));
    await mkdir(join(dir, ".oxolotl/evolution"), { recursive: true });
    await writeFile(join(dir, ".oxolotl/evolution/coach.md"), "# Coach\n");
    const result = spawnSync("node", [cli, "evolve", "--json"], {
      cwd: dir,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${fakeOrcaDir}:${process.env.PATH}`,
        FAKE_ORCA_LOG: log,
      },
    });
    const calls = (await readFile(log, "utf8").catch(() => ""))
      .split("\n")
      .filter(Boolean)
      .map((line) => (JSON.parse(line) as { args: string[] }).args);
    const launches = calls.filter(([a, b]) => a === "agent" && b === "launch");
    return { result, launches };
  } finally {
    await removeProject(dir);
  }
}

describe("evolve", () => {
  it("starts a coach session with on-demand", async () => {
    const { result, launches } = await evolveIn("on-demand");
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      terminal: "term_2",
    });
    expect(launches).toHaveLength(1);
    const [launch] = launches;
    expect(launch?.[launch.indexOf("--prompt") + 1]).toBe(
      "# Coach\n\nThe autonomy level of this project is 2.\n",
    );
  });

  it("starts nothing with off and names the next step", async () => {
    const { result, launches } = await evolveIn("off");
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/evolution is off .*Set it to "on-demand"/);
    expect(launches).toEqual([]);
  });
});
