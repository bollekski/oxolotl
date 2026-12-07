import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli, gitProject, removeProject } from "./project.ts";

// Runs the built CLI with test/fake-orca first on PATH, as `orca` is in an Orca terminal, and a
// claude session of the task in a config folder of its own.
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");
const item = "release-1/010-alpha/020-built";

async function sessionOf(config: string, project: string): Promise<void> {
  const folder = join(
    config,
    "projects",
    project.replace(/[^a-zA-Z0-9]/g, "-"),
  );
  await mkdir(folder, { recursive: true });
  const user = (minute: number, content: string) => ({
    type: "user",
    cwd: project,
    timestamp: `2026-12-07T09:${String(minute).padStart(2, "0")}:00.000Z`,
    message: { role: "user", content },
    origin: { kind: "human" },
  });
  const rows = [
    user(
      0,
      "Your task ID is: task_1\n--dispatch-id ctx_1\n=== TASK ===\nBuild it.",
    ),
    user(22, "mark this session for the coach"),
  ];
  await writeFile(
    join(folder, "session.jsonl"),
    `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`,
  );
}

describe("messages", () => {
  it("--json gives the user's messages of every task of the item's runs and writes no file", async () => {
    const dir = await gitProject("basic");
    const outside = await mkdtemp(join(tmpdir(), "oxolotl-messages-"));
    try {
      execFileSync("git", ["add", "-A"], { cwd: dir });
      await sessionOf(outside, dir);
      const status = () =>
        execFileSync(
          "git",
          ["status", "--porcelain", "--untracked-files=all"],
          {
            cwd: dir,
            encoding: "utf8",
          },
        );
      const statusBefore = status();
      const before = await readdir(outside, { recursive: true });
      const result = spawnSync("node", [cli, "messages", item, "--json"], {
        cwd: dir,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${fakeOrcaDir}:${process.env.PATH}`,
          FAKE_ORCA_LOG: join(outside, "orca.log"),
          CLAUDE_CONFIG_DIR: outside,
          FAKE_ORCA_RUNS: JSON.stringify([
            {
              id: "run_1",
              objective: `${item}: build`,
              tasks: [
                { id: "task_1", status: "completed", title: `${item} build` },
                { id: "task_2", status: "ready", title: `${item} verify` },
              ],
            },
          ]),
          FAKE_ORCA_WORKERS: JSON.stringify([
            {
              taskId: "task_1",
              dispatchId: "ctx_1",
              details: {
                dispatch: {
                  hostScope: { kind: "local" },
                  dispatchedAt: "2026-12-07T08:59:00.000Z",
                  completedAt: "2026-12-07T09:10:00.000Z",
                },
                worker: {
                  startOptions: { launch: { effective: { agent: "claude" } } },
                },
              },
            },
          ]),
        },
      });

      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual({
        schemaVersion: 1,
        item,
        tasks: [
          {
            runId: "run_1",
            taskId: "task_1",
            title: `${item} build`,
            messages: [
              {
                at: "2026-12-07T09:22:00.000Z",
                text: "mark this session for the coach",
              },
            ],
          },
          {
            runId: "run_1",
            taskId: "task_2",
            title: `${item} verify`,
            messages: { unavailable: "no worker took the task" },
          },
        ],
      });
      expect(status()).toBe(statusBefore);
      expect((await readdir(outside, { recursive: true })).sort()).toEqual(
        [...before, "orca.log"].sort(),
      );
    } finally {
      await removeProject(dir);
      await rm(outside, { recursive: true, force: true });
    }
  });
});
