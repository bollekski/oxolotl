import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { homeEnv } from "../user-home.ts";
import { cli, gitProject, pathWith, removeProject } from "./project.ts";

// Runs the built CLI in a terminal of the herdr app (HC_TERMINAL_ID, test/fake-hc first on PATH)
// and outside any runner's terminal; test/cli/run-start.test.ts runs it in an Orca terminal.
const fakeHcDir = join(import.meta.dirname, "../fake-hc");

let project: string;
let outside: string;

beforeEach(async () => {
  project = await gitProject("run");
  outside = await mkdtemp(join(tmpdir(), "oxolotl-herdr-cli-"));
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: project, encoding: "utf8" });
  git("symbolic-ref", "HEAD", "refs/heads/main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
});

afterEach(async () => {
  await removeProject(project);
  await removeProject(outside);
});

function oxo(args: string[], terminal: "herdr" | "none") {
  return spawnSync("node", [cli, ...args], {
    cwd: project,
    encoding: "utf8",
    env: {
      ...process.env,
      ...homeEnv(outside),
      PATH: pathWith(fakeHcDir),
      ORCA_TERMINAL_HANDLE: "",
      HC_TERMINAL_ID: terminal === "herdr" ? "t_user" : "",
      FAKE_HC_STATE: join(outside, "hc.json"),
      FAKE_HC_LOG: join(outside, "hc-calls.jsonl"),
      FAKE_HC_NOW: "2026-12-07T08:00:00.000Z",
      CLAUDE_CONFIG_DIR: join(outside, "claude"),
    },
  });
}

async function hcCalls(): Promise<string[][]> {
  return (await readFile(join(outside, "hc-calls.jsonl"), "utf8"))
    .split("\n")
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { args: string[] }).args);
}

describe("the runner of the terminal", () => {
  it("in a terminal of the herdr app starts the run's coordinator through hc in the run's worktree", async () => {
    const result = oxo(["run", "start", "010-ready", "--json"], "herdr");
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    const worktree = join(
      outside,
      ".herdr/worktrees",
      project.split("/").at(-1) ?? "",
      "run-010-ready",
    );
    expect(JSON.parse(result.stdout).runs[0]).toMatchObject({
      worktree: { path: worktree, branch: "run/010-ready" },
      coordinator: { handle: "t1" },
    });
    const run = (await hcCalls()).find((args) => args[0] === "run");
    expect(run?.slice(0, 6)).toEqual([
      "run",
      "--bg",
      "--json",
      "--cwd",
      worktree,
      "--no-parent",
    ]);
  });

  it("outside a runner's terminal refuses a run start with exit 1, naming both runners", () => {
    const result = oxo(["run", "start", "010-ready"], "none");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "neither HC_TERMINAL_ID (a terminal of the herdr app) nor ORCA_TERMINAL_HANDLE (an Orca terminal) is set. Run oxo in a terminal of the herdr app or of Orca.",
    );
  });

  it("oxo messages lists what the user typed into a herdr task's session, without the brief", async () => {
    const runs = join(project, ".git/oxolotl/runs");
    await mkdir(runs, { recursive: true });
    await writeFile(
      join(runs, "run_h.json"),
      JSON.stringify({
        runId: "run_h",
        objective: "010-ready: Ready",
        created: "2026-12-07T08:00:00.000Z",
        worktree: { path: "/work/run", branch: "run/010-ready" },
        tasks: [
          {
            taskId: "task_1",
            title: "010-ready build",
            brief: "Build it.",
            deps: [],
            session: "t5",
            outcome: null,
            question: null,
            noticed: null,
          },
        ],
        news: [],
        questions: 0,
      }),
    );
    await writeFile(
      join(outside, "hc.json"),
      JSON.stringify({
        next: 6,
        terminals: {
          t5: {
            address: "t5",
            cwd: "/work/run",
            created_ms: Date.parse("2026-12-07T08:00:00.000Z"),
            labels: { "oxo.agent": "claude" },
            state: "live",
            status: { state: "working" },
            turn: 1,
          },
        },
      }),
    );
    const sessions = join(outside, "claude/projects/-work-run");
    await mkdir(sessions, { recursive: true });
    const user = (minute: string, content: string) => ({
      type: "user",
      cwd: "/work/run",
      timestamp: `2026-12-07T08:${minute}:00.000Z`,
      origin: { kind: "human" },
      message: { role: "user", content },
    });
    await writeFile(
      join(sessions, "worker.jsonl"),
      `${[user("01", "Build it."), user("04", "mind the fixture")]
        .map((row) => JSON.stringify(row))
        .join("\n")}\n`,
    );

    const result = oxo(["messages", "010-ready", "--json"], "herdr");
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      item: "010-ready",
      tasks: [
        {
          runId: "run_h",
          taskId: "task_1",
          title: "010-ready build",
          messages: [
            { at: "2026-12-07T08:04:00.000Z", text: "mind the fixture" },
          ],
        },
      ],
    });
  });
});
