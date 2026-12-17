import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createBuiltinAgentCatalog } from "../../src/logic/agent-catalog.builtin/index.ts";
import {
  RunnerError,
  type RunPlan,
} from "../../src/logic/runner.contract/index.ts";
import { createOrcaRunner } from "../../src/logic/runner.orca/index.ts";
import { restoreEnv } from "../restore-env.ts";

// Runs the Orca runner against test/fake-orca/orca, which records each call.
const fakeOrca = join(import.meta.dirname, "../fake-orca/orca");

type Call = {
  args: string[];
  terminalHandle: string | null;
  stdin: string | null;
};

let dir: string;
let log: string;
const saved = { ...process.env };

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "oxolotl-orca-"));
  log = join(dir, "calls.jsonl");
  process.env.FAKE_ORCA_LOG = log;
  // Inside an Orca terminal the variable is set, including when a call needs another sender.
  process.env.ORCA_TERMINAL_HANDLE = "term_outer";
});

afterEach(async () => {
  restoreEnv(saved);
  await rm(dir, { recursive: true, force: true });
});

async function calls(): Promise<Call[]> {
  return (await readFile(log, "utf8"))
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Call);
}

const plan: RunPlan = {
  items: ["release-1/010-a"],
  objective: "release-1/010-a: A",
  place: { kind: "worktree", base: "main" },
  tasks: [
    {
      key: "build",
      title: "release-1/010-a build",
      brief: "Build it.",
      deps: [],
    },
    {
      key: "verify",
      title: "release-1/010-a verify",
      brief: "Verify it.",
      deps: ["build"],
    },
  ],
};

const heldWorkers = JSON.stringify([
  {
    taskId: "task_2",
    dispatchId: "dispatch_2",
    runId: "run_6",
    dispatchStatus: "completed",
    agentTerminalHandle: "term_worker",
  },
  {
    taskId: "task_3",
    dispatchId: "dispatch_3",
    runId: "run_7",
    dispatchStatus: "dispatched",
    agentTerminalHandle: "term_worker",
  },
  {
    taskId: "task_4",
    dispatchId: "dispatch_4",
    runId: "run_7",
    dispatchStatus: "dispatched",
    agentTerminalHandle: "term_other_worker",
  },
]);

const runner = () =>
  createOrcaRunner({
    cli: fakeOrca,
    repoDir: "/repo",
    agents: createBuiltinAgentCatalog(),
  });

describe("Orca runner", () => {
  it.each([
    {
      read: 70,
      written: 8,
      inputTokens: {
        unavailable: "unknown whether input includes cache writes",
      },
      cacheReadTokens: 60,
      cacheWriteTokens: 5,
    },
    {
      read: 70,
      written: undefined,
      inputTokens: { unavailable: "agent did not report cache write tokens" },
      cacheReadTokens: 60,
      cacheWriteTokens: {
        unavailable: "agent did not report cache write tokens",
      },
    },
    {
      read: undefined,
      written: 8,
      inputTokens: { unavailable: "agent did not report cache read tokens" },
      cacheReadTokens: {
        unavailable: "agent did not report cache read tokens",
      },
      cacheWriteTokens: 5,
    },
    {
      read: 70,
      written: 3,
      inputTokens: 90,
      cacheReadTokens: 60,
      cacheWriteTokens: 0,
    },
  ])(
    "uses the worker's token deltas despite a guardian (reads $read, writes $written)",
    async ({
      read,
      written,
      inputTokens,
      cacheReadTokens,
      cacheWriteTokens,
    }) => {
      process.env.CODEX_HOME = dir;
      process.env.FAKE_ORCA_WORKERS = JSON.stringify([
        {
          taskId: "task_1",
          dispatchId: "ctx_1",
          details: {
            dispatch: {
              hostScope: { kind: "local" },
              dispatchedAt: "2026-12-04 12:00:00",
              completedAt: "2026-12-04T12:00:07.500Z",
            },
            worker: {
              startOptions: {
                launch: {
                  effective: {
                    agent: "codex",
                    model: "example-model",
                    effort: "medium",
                  },
                },
              },
            },
          },
        },
      ]);
      expect(await runner().dispatchStartedAt?.("ctx_1")).toBe(
        Date.UTC(2026, 11, 4, 12),
      );
      const folder = join(dir, "sessions/2026/12/04");
      await mkdir(folder, { recursive: true });
      const prompt = {
        type: "response_item",
        timestamp: "2026-12-04T12:00:01.000Z",
        payload: {
          role: "user",
          type: "message",
          content: [
            {
              type: "input_text",
              text: "Your task ID is: task_1\n--dispatch-id ctx_1\n=== TASK ===",
            },
          ],
        },
      };
      const snapshot = (
        timestamp: string,
        input: number,
        output: number,
        read: number | undefined,
        written: number | undefined,
      ) => ({
        type: "event_msg",
        timestamp,
        payload: {
          type: "token_count",
          info: {
            total_token_usage: {
              input_tokens: input,
              output_tokens: output,
              cached_input_tokens: read,
              cache_write_input_tokens: written,
            },
          },
        },
      });
      const said = (time: string, text: string) => ({
        type: "response_item",
        timestamp: `2026-12-04T12:00:${time}Z`,
        payload: {
          role: "user",
          type: "message",
          content: [{ type: "input_text", text }],
        },
      });
      const entries = [
        snapshot("2026-12-04T11:59:58.000Z", 50, 5, 10, 3),
        prompt,
        said("01.100", "<skill>\n<name>caveman</name>\n</skill>"),
        said(
          "02.000",
          "You have 1 orchestration message. Run `orca orchestration check --terminal term_1`.",
        ),
        said("03.000", "keep the tests"),
        snapshot("2026-12-04T12:00:06.000Z", 200, 30, read, written),
        said("08.000", "thanks"),
      ];
      for (const [file, source] of [
        ["rollout-worker.jsonl", "cli"],
        ["rollout-guardian.jsonl", { subagent: { other: "guardian" } }],
      ] as const) {
        const meta = {
          type: "session_meta",
          payload: { cwd: "/repo", source },
        };
        await writeFile(
          join(folder, file),
          `${[meta, ...entries].map((row) => JSON.stringify(row)).join("\n")}\n`,
        );
      }

      expect(await runner().taskExecutions("run_1", ["task_1"])).toEqual(
        new Map([
          [
            "task_1",
            {
              agent: "codex",
              model: "example-model",
              effort: "medium",
              inputTokens,
              outputTokens: 25,
              cacheReadTokens,
              cacheWriteTokens,
              cost: { unavailable: "agent did not report costs" },
              durationMs: 7500,
              userMessages: 1,
            },
          ],
        ]),
      );
    },
  );

  it("counts the messages the user typed into a claude worker, without Orca's text", async () => {
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.FAKE_ORCA_WORKERS = JSON.stringify([
      {
        taskId: "task_1",
        dispatchId: "ctx_1",
        details: {
          dispatch: {
            hostScope: { kind: "local" },
            dispatchedAt: "2026-12-07T08:00:00.000Z",
            completedAt: "2026-12-07T08:10:00.000Z",
          },
          worker: {
            startOptions: { launch: { effective: { agent: "claude" } } },
          },
        },
      },
    ]);
    const folder = join(dir, "projects/-repo");
    await mkdir(folder, { recursive: true });
    const user = (
      minute: number,
      content: unknown,
      extra: Record<string, unknown> = { origin: { kind: "human" } },
    ) => ({
      type: "user",
      cwd: "/repo",
      timestamp: `2026-12-07T08:${String(minute).padStart(2, "0")}:00.000Z`,
      message: { role: "user", content },
      ...extra,
    });
    const rows = [
      user(
        1,
        "Your task ID is: task_1\n--dispatch-id ctx_1\n=== TASK ===\nBuild it.",
      ),
      user(2, "Base directory for this skill: /skills/x", { isMeta: true }),
      user(
        3,
        "\nYou have 1 orchestration message. Run `orca orchestration check --terminal term_1`.",
      ),
      user(4, [{ type: "tool_result", content: "ok" }], {}),
      user(5, "<task-notification>done</task-notification>", {
        origin: { kind: "task-notification" },
      }),
      user(6, "why only there?"),
      user(7, [{ type: "text", text: "ok, go on" }]),
      user(11, "thanks"),
    ];
    await writeFile(
      join(folder, "session.jsonl"),
      `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`,
    );

    const execution = (await runner().taskExecutions("run_1", ["task_1"])).get(
      "task_1",
    );

    expect(execution?.userMessages).toBe(2);
    expect(JSON.stringify(execution)).not.toContain("why only there?");
  });

  it("reports the user's messages as not available when it cannot read the session", async () => {
    process.env.FAKE_ORCA_WORKERS = JSON.stringify([
      {
        taskId: "task_1",
        dispatchId: "ctx_1",
        details: {
          dispatch: {
            hostScope: { kind: "ssh" },
            dispatchedAt: "2026-12-07T08:00:00.000Z",
          },
          worker: {
            startOptions: { launch: { effective: { agent: "claude" } } },
          },
        },
      },
    ]);

    expect(
      (await runner().taskExecutions("run_1", ["task_1"])).get("task_1")
        ?.userMessages,
    ).toEqual({
      unavailable:
        "session is on another execution host or its host is unknown",
    });
  });

  it("reads the user's messages of a claude task up to the next dispatch in its session, after the task reported done too", async () => {
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.FAKE_ORCA_WORKERS = JSON.stringify([
      {
        taskId: "task_1",
        dispatchId: "ctx_1",
        details: {
          dispatch: {
            hostScope: { kind: "local" },
            dispatchedAt: "2026-12-07T08:00:00.000Z",
            completedAt: "2026-12-07T08:10:00.000Z",
          },
          worker: {
            startOptions: { launch: { effective: { agent: "claude" } } },
          },
        },
      },
    ]);
    const folder = join(dir, "projects/-repo");
    await mkdir(folder, { recursive: true });
    const user = (minute: number, content: string) => ({
      type: "user",
      cwd: "/repo",
      timestamp: `2026-12-07T08:${String(minute).padStart(2, "0")}:00.000Z`,
      message: { role: "user", content },
      origin: { kind: "human" },
    });
    const rows = [
      user(
        1,
        "Your task ID is: task_1\n--dispatch-id ctx_1\n=== TASK ===\nBuild it.",
      ),
      user(
        3,
        "\nYou have 1 orchestration message. Run `orca orchestration check --terminal term_1`.",
      ),
      user(6, "why only there?"),
      user(22, "mark this session\nfor the coach"),
      user(
        30,
        "Your task ID is: task_2\n--dispatch-id ctx_2\n=== TASK ===\nVerify it.",
      ),
      user(31, "about the second task"),
    ];
    await writeFile(
      join(folder, "session.jsonl"),
      `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`,
    );

    expect(await runner().userMessages("run_1", ["task_1"])).toEqual(
      new Map([
        [
          "task_1",
          [
            { at: "2026-12-07T08:06:00.000Z", text: "why only there?" },
            {
              at: "2026-12-07T08:22:00.000Z",
              text: "mark this session\nfor the coach",
            },
          ],
        ],
      ]),
    );
  });

  it.each([
    [
      "the agent no longer holds its session",
      [{ taskId: "task_1", dispatchId: "ctx_1" }],
      "runner found no local session matching the dispatch",
    ],
    ["no worker took the task", [], "no worker took the task"],
  ])("names the reason when %s", async (_case, workers, reason) => {
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.FAKE_ORCA_WORKERS = JSON.stringify(
      workers.map((worker) => ({
        ...worker,
        details: {
          dispatch: {
            hostScope: { kind: "local" },
            dispatchedAt: "2026-12-07T08:00:00.000Z",
          },
          worker: {
            startOptions: { launch: { effective: { agent: "claude" } } },
          },
        },
      })),
    );

    expect(
      (await runner().userMessages("run_1", ["task_1"])).get("task_1"),
    ).toEqual({ unavailable: reason });
  });

  it("lists every run whose objective names the item, newest first, with the item's tasks", async () => {
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      {
        id: "run_2",
        objective: "release-1/010-a: again",
        tasks: [
          { id: "task_3", status: "ready", title: "release-1/010-a build" },
        ],
      },
      {
        id: "run_other",
        objective: "release-1/020-b: B",
        tasks: [],
      },
      {
        id: "run_1",
        objective: "release-1/020-b release-1/010-a: both",
        tasks: [
          { id: "task_1", status: "completed", title: "release-1/020-b build" },
          { id: "task_2", status: "completed", title: "release-1/010-a build" },
        ],
      },
    ]);

    expect(
      (await runner().runsOf("release-1/010-a")).map(({ runId, tasks }) => [
        runId,
        tasks.map(({ taskId }) => taskId),
      ]),
    ).toEqual([
      ["run_2", ["task_3"]],
      ["run_1", ["task_2"]],
    ]);
  });

  it("creates worktree, sender terminal, run and one task per step, deps as task ids, then closes the sender", async () => {
    const created = await runner().create(plan);
    expect(created).toEqual({
      runId: "run_1",
      worktree: {
        path: "/fake/workspaces/run-release-1-010-a",
        branch: "run/release-1/010-a",
      },
      tasks: [
        { key: "build", taskId: "task_1" },
        { key: "verify", taskId: "task_2" },
      ],
    });
    expect(runner().runBranch("release-1/010-a")).toBe("run/release-1/010-a");
    const made = await calls();
    expect(made.map((call) => call.args.slice(0, 2).join(" "))).toEqual([
      "repo add",
      "worktree create",
      "terminal create",
      "orchestration run-create",
      "orchestration task-create",
      "orchestration task-create",
      "terminal close",
    ]);
    const [, , , , build, verify, close] = made;
    expect(close?.args).toEqual(
      expect.arrayContaining(["--terminal", "term_1"]),
    );
    expect(build?.args).toContain("term_1");
    expect(build?.stdin).toBe("Build it.");
    expect(build?.args).not.toContain("--deps");
    expect(verify?.args).toEqual(
      expect.arrayContaining(["--deps", '["task_1"]', "--run", "run_1"]),
    );
  });

  it("starts the worktree from the plan's base branch", async () => {
    await runner().create(plan);
    const [, worktree] = await calls();
    expect(worktree?.args).toEqual(
      expect.arrayContaining([
        "--branch",
        "run/release-1/010-a",
        "--base-branch",
        "main",
      ]),
    );
  });

  it("creates the run in an existing checkout without a worktree", async () => {
    const created = await runner().create({
      ...plan,
      place: { kind: "checkout", path: "/repo", branch: "main" },
    });
    expect(created.worktree).toEqual({ path: "/repo", branch: "main" });
    const made = await calls();
    expect(made.map((call) => call.args.slice(0, 2).join(" "))).toEqual([
      "terminal create",
      "orchestration run-create",
      "orchestration task-create",
      "orchestration task-create",
      "terminal close",
    ]);
    expect(made[0]?.args).toContain("path:/repo");
  });

  it("finds a run by any id its objective lists, in the full objective", async () => {
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      {
        id: "run_many",
        objective: "release-1/020-b release-1/010-a: B",
        tasks: [
          { id: "task_a", status: "ready", title: "release-1/010-a build" },
          { id: "task_b", status: "ready", title: "release-1/020-b build" },
        ],
      },
    ]);
    expect(await runner().runOf("release-1/010-a")).toMatchObject({
      runId: "run_many",
      tasks: [{ taskId: "task_a" }],
    });
    const [list] = await calls();
    expect(list?.args).toContain("--full");
  });

  it("does not take an id named after the colon for a listed one", async () => {
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      { id: "run_1", objective: "release-1/020-b: after release-1/010-a" },
    ]);
    expect(await runner().runOf("release-1/010-a")).toBeNull();
  });

  it("tells whether a coordinator's terminal is closed", async () => {
    process.env.FAKE_ORCA_CLOSED = "term_gone";
    expect(await runner().coordinatorClosed("term_gone")).toBe(true);
    expect(await runner().coordinatorClosed("term_open")).toBe(false);
  });

  it("counts a handle Orca no longer knows as closed, and passes other refusals on", async () => {
    process.env.FAKE_ORCA_FAIL = "terminal show=terminal_handle_stale";
    expect(await runner().coordinatorClosed("term_old")).toBe(true);
    process.env.FAKE_ORCA_FAIL = "terminal show=runtime_access_denied";
    await expect(runner().coordinatorClosed("term_old")).rejects.toMatchObject({
      code: "runtime_access_denied",
    });
  });

  it("launches the coordinator in the worktree and binds its terminal to the run", async () => {
    const started = await runner().startCoordinator({
      runId: "run_1",
      worktree: "/fake/workspaces/run-a",
      agent: "codex",
      model: "gpt-x",
      effort: "high",
      brief: "Coordinate `run_1`.",
    });
    expect(started).toEqual({ handle: "term_2" });
    const [launch, bind] = await calls();
    expect(launch?.args).toEqual([
      "agent",
      "launch",
      "--surface",
      "terminal",
      "--worktree",
      "path:/fake/workspaces/run-a",
      "--agent",
      "codex",
      "--model",
      "gpt-x",
      "--effort",
      "high",
      "--prompt",
      "Coordinate `run_1`.",
      "--json",
    ]);
    expect(launch?.terminalHandle).toBeNull();
    expect(bind).toMatchObject({
      args: [
        "orchestration",
        "run-use",
        "--id",
        "run_1",
        "--from",
        "term_2",
        "--json",
      ],
      terminalHandle: null,
    });
  });

  it("launches claude without model and effort when the role names none", async () => {
    await runner().startCoordinator({
      runId: "run_1",
      worktree: "/w",
      agent: null,
      model: null,
      effort: null,
      brief: "b",
    });
    const [launch] = await calls();
    expect(launch?.args).toEqual(expect.arrayContaining(["--agent", "claude"]));
    expect(launch?.args).not.toContain("--model");
    expect(launch?.args).not.toContain("--effort");
  });

  it("closes the coordinator and fails startup when Orca refuses to bind it", async () => {
    process.env.FAKE_ORCA_FAIL = "orchestration run-use=consumer_fenced";
    await expect(
      runner().startCoordinator({
        runId: "run_1",
        worktree: "/w",
        agent: null,
        model: null,
        effort: null,
        brief: "b",
      }),
    ).rejects.toMatchObject({ code: "consumer_fenced" });
    expect((await calls()).at(-1)?.args).toEqual([
      "terminal",
      "close",
      "--terminal",
      "term_2",
      "--json",
    ]);
  });

  it("launches a single agent session in the workspace and answers its terminal", async () => {
    const started = await runner().launchAgent({
      workspace: "/project",
      agent: "claude",
      model: "haiku",
      effort: null,
      prompt: "/capture the idea",
    });
    expect(started).toEqual({ handle: "term_2" });
    const [launch] = await calls();
    expect(launch?.args).toEqual([
      "agent",
      "launch",
      "--surface",
      "terminal",
      "--worktree",
      "path:/project",
      "--agent",
      "claude",
      "--model",
      "haiku",
      "--prompt",
      "/capture the idea",
      "--json",
    ]);
  });

  it.each([
    ["codex", "/capture x", "codex", "$capture x"],
    ["codex", "Fix a/b", "codex", "Fix a/b"],
    ["agy", "/capture x", "antigravity", "/capture x"],
  ])(
    "writes a session of %s with the prompt %j as the agent takes it",
    async (agent, prompt, orcaAgent, sent) => {
      await runner().launchAgent({
        workspace: "/project",
        agent,
        model: null,
        effort: null,
        prompt,
      });
      const [launch] = await calls();
      expect(launch?.args).toEqual(
        expect.arrayContaining(["--agent", orcaAgent, "--prompt", sent]),
      );
    },
  );

  it("launches a single session in a new worktree of its own from the base branch", async () => {
    const started = await runner().launchAgentInWorktree({
      item: "release-1/010-a",
      base: "main",
      agent: "claude",
      model: null,
      effort: null,
      prompt: "Work on it.",
    });
    expect(started).toEqual({
      handle: "term_2",
      worktree: {
        path: "/fake/workspaces/session-release-1-010-a",
        branch: "session/release-1/010-a",
      },
    });
    const made = await calls();
    expect(made.map((call) => call.args.slice(0, 2).join(" "))).toEqual([
      "repo add",
      "worktree create",
      "agent launch",
    ]);
    const [, worktree, launch] = made;
    expect(worktree?.args).toEqual(
      expect.arrayContaining([
        "--branch",
        "session/release-1/010-a",
        "--base-branch",
        "main",
      ]),
    );
    expect(launch?.args).toEqual(
      expect.arrayContaining([
        "--worktree",
        "path:/fake/workspaces/session-release-1-010-a",
        "--prompt",
        "Work on it.",
      ]),
    );
  });

  it("names the installed agents it starts as a launch takes them", async () => {
    process.env.FAKE_ORCA_AGENTS = "antigravity,another-agent,claude";
    expect(await runner().installedAgents()).toEqual(["claude", "agy"]);
  });

  it("calls Orca without the terminal handle of its own environment", async () => {
    await runner().create(plan);
    for (const call of await calls()) expect(call.terminalHandle).toBeNull();
  });

  it("finds the newest run of the story by its objective, across pages, with the story's tasks", async () => {
    const filler = Array.from({ length: 50 }, (_, index) => ({
      id: `run_other_${index}`,
      objective: "release-1/010-ab: another story",
      tasks: [],
    }));
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      ...filler,
      {
        id: "run_new",
        objective: "release-1/010-a: A",
        tasks: [
          { id: "task_b", status: "completed", title: "release-1/010-a build" },
          { id: "task_x", status: "ready", title: "unrelated" },
          { id: "task_f", status: "failed", title: "release-1/010-a fix-1" },
          {
            id: "task_v",
            status: "dispatched",
            title: "release-1/010-a verify",
            deps: '["task_b"]',
            dispatchId: "ctx_v",
            assignee: "term_v",
          },
          { id: "task_r", status: "blocked", title: "release-1/010-a review" },
        ],
      },
      { id: "run_old", objective: "release-1/010-a: A", tasks: [] },
    ]);
    expect(await runner().runOf("release-1/010-a")).toEqual({
      runId: "run_new",
      tasks: [
        {
          taskId: "task_b",
          title: "release-1/010-a build",
          state: "completed",
          worker: null,
        },
        {
          taskId: "task_f",
          title: "release-1/010-a fix-1",
          state: "failed",
          worker: null,
        },
        {
          taskId: "task_v",
          title: "release-1/010-a verify",
          state: "open",
          worker: "term_v",
          dispatchId: "ctx_v",
        },
        {
          taskId: "task_r",
          title: "release-1/010-a review",
          state: "open",
          worker: null,
        },
      ],
    });
    const listed = (await calls()).filter(
      (call) => call.args[1] === "run-list",
    );
    expect(listed).toHaveLength(2);
    expect(listed[1]?.args).toEqual(expect.arrayContaining(["--cursor", "50"]));
  });

  it("finds no run for a story that has none", async () => {
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      { id: "run_1", objective: "release-1/020-b: B", tasks: [] },
    ]);
    expect(await runner().runOf("release-1/010-a")).toBeNull();
  });

  it("adds tasks to a run from its own terminal, deps as task ids", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_coord";
    const added = await runner().addTasks("run_7", [
      {
        key: "fix-1",
        title: "release-1/010-a fix-1",
        brief: "Fix it.",
        deps: [],
      },
      {
        key: "verify-1",
        title: "release-1/010-a verify-1",
        brief: "Verify it.",
        deps: ["fix-1"],
      },
    ]);
    expect(added).toEqual([
      { key: "fix-1", taskId: "task_1" },
      { key: "verify-1", taskId: "task_2" },
    ]);
    const [fix, verify] = await calls();
    expect(fix?.args).toEqual(
      expect.arrayContaining(["--run", "run_7", "--from", "term_coord"]),
    );
    expect(fix?.stdin).toBe("Fix it.");
    expect(verify?.args).toEqual(
      expect.arrayContaining(["--deps", '["task_1"]']),
    );
    expect(fix?.terminalHandle).toBe("term_coord");
  });

  it("throws Orca's error code and still closes the sender", async () => {
    process.env.FAKE_ORCA_FAIL = "orchestration run-create=run_not_found";
    const created = runner().create(plan);
    await expect(created).rejects.toBeInstanceOf(RunnerError);
    await expect(created).rejects.toMatchObject({ code: "run_not_found" });
    await expect(created).rejects.toThrow(
      /orchestration run-create failed with run_not_found/,
    );
    expect((await calls()).at(-1)?.args.slice(0, 2)).toEqual([
      "terminal",
      "close",
    ]);
  });

  it("answers the created run when Orca refuses to close the sender", async () => {
    process.env.FAKE_ORCA_FAIL = "terminal close=terminal_handle_stale";
    const created = await runner().create(plan);
    expect(created.runId).toBe("run_1");
    expect(created.tasks).toHaveLength(2);
  });
});

describe("task commands of a run", () => {
  const tasks = [
    { id: "task_1", status: "completed", title: "release-1/010-a build" },
    { id: "task_2", status: "ready", title: "release-1/010-a verify" },
    {
      id: "task_3",
      status: "dispatched",
      title: "release-1/010-a review",
      assignee: "term_worker",
      dispatchId: "dispatch_3",
    },
    { id: "task_4", status: "pending", title: "release-1/010-a fix-1" },
  ];
  beforeEach(() => {
    process.env.FAKE_ORCA_RUNS = JSON.stringify([
      { id: "run_7", objective: "release-1/010-a: A", tasks },
    ]);
  });

  it("lists only the ready tasks of the run", async () => {
    expect(await runner().readyTasks("run_7")).toEqual([
      { taskId: "task_2", title: "release-1/010-a verify" },
    ]);
    const [listed] = await calls();
    expect(listed?.args).toEqual([
      "orchestration",
      "task-list",
      "--run",
      "run_7",
      "--json",
    ]);
  });

  it("starts a worker on the task where the run works, from its own terminal, in Orca's agent name", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_coord";
    await runner().startWorker({
      runId: "run_7",
      taskId: "task_2",
      agent: "agy",
      model: "gemini-3-pro",
      effort: "high",
    });
    const [started] = await calls();
    expect(started?.args).toEqual([
      "orchestration",
      "worker-start",
      "--from",
      "term_coord",
      "--run",
      "run_7",
      "--task",
      "task_2",
      "--worktree",
      "current",
      "--agent",
      "antigravity",
      "--model",
      "gemini-3-pro",
      "--effort",
      "high",
      "--json",
    ]);
    expect(started?.terminalHandle).toBe("term_coord");
  });

  it("waits on the run's mailbox and maps each kind of worker news", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_coord";
    process.env.FAKE_ORCA_MAIL = JSON.stringify([
      {
        id: "msg_1",
        type: "worker_done",
        from: "term_worker",
        subject: "Built it",
        body: "Built and committed.",
        payload: { taskId: "task_1", dispatchId: "d_1", outcome: "succeeded" },
      },
      {
        id: "msg_2",
        type: "worker_done",
        from: "term_worker",
        subject: "No access",
        body: "The repo is not readable.",
        payload: JSON.stringify({
          taskId: "task_3",
          dispatchId: "d_3",
          outcome: "failed",
        }),
      },
      {
        id: "msg_3",
        type: "question",
        from: "dispatch:d_3",
        body: "Which base branch?",
        payload: { taskId: "task_3" },
      },
      {
        id: "msg_4",
        type: "escalation",
        from: "term_worker",
        subject: "Worker stopped without reporting",
        body: "The worker ended its turn.",
        payload: { taskId: "task_3", dispatchId: "d_3" },
      },
      { id: "msg_5", type: "status", from: "term_worker", subject: "Halfway" },
    ]);
    expect(await runner().waitForWorkers("run_7", 540000)).toEqual([
      {
        kind: "finished",
        taskId: "task_1",
        summary: "Built it",
        result: "Built and committed.",
      },
      {
        kind: "failed",
        taskId: "task_3",
        summary: "No access",
        result: "The repo is not readable.",
      },
      {
        kind: "asking",
        taskId: "task_3",
        questionId: "msg_3",
        question: "Which base branch?",
      },
      {
        kind: "blocked",
        taskId: "task_3",
        summary: "Worker stopped without reporting",
        reason: "The worker ended its turn.",
      },
    ]);
    const [checked] = await calls();
    expect(checked?.args).toEqual([
      "orchestration",
      "check",
      "--run",
      "run_7",
      "--terminal",
      "term_coord",
      "--wait",
      "--types",
      "worker_done,question,escalation",
      "--timeout-ms",
      "540000",
      "--json",
    ]);
    expect(checked?.terminalHandle).toBe("term_coord");
  });

  it("answers no news when the wait times out", async () => {
    expect(await runner().waitForWorkers("run_7", 1000)).toEqual([]);
  });

  it("keeps waiting after a batch without worker news", async () => {
    process.env.FAKE_ORCA_MAIL = JSON.stringify([
      { id: "msg_5", type: "status", subject: "Halfway", payload: "opaque" },
    ]);
    expect(await runner().waitForWorkers("run_7", 540000)).toEqual([]);
    expect((await calls()).map((call) => call.args[1])).toEqual([
      "check",
      "check",
    ]);
  });

  it.each([
    ["completed", "succeeded"],
    ["failed", "failed"],
  ] as const)(
    "reports the task its terminal holds as %s with worker_done and the task's dispatch",
    async (outcome, orcaOutcome) => {
      process.env.ORCA_TERMINAL_HANDLE = "term_worker";
      process.env.FAKE_ORCA_WORKERS = heldWorkers;
      expect(
        await runner().finishTask({
          outcome,
          summary: "Reviewed",
          result: "Two findings.\nSee the run report.",
        }),
      ).toEqual({ runId: "run_7", taskId: "task_3" });
      const [listed, sent] = await calls();
      expect(listed?.args).toEqual([
        "orchestration",
        "worker-list",
        "--terminal-state",
        "active",
        "--full",
        "--json",
      ]);
      expect(sent?.args).toEqual([
        "orchestration",
        "send",
        "--from",
        "term_worker",
        "--type",
        "worker_done",
        "--subject",
        "Reviewed",
        "--body-file",
        "-",
        "--task-id",
        "task_3",
        "--dispatch-id",
        "dispatch_3",
        "--outcome",
        orcaOutcome,
        "--json",
      ]);
      expect(sent?.stdin).toBe("Two findings.\nSee the run report.");
      expect(sent?.terminalHandle).toBe("term_worker");
    },
  );

  it("finishes a held task listed beyond the first page of active workers", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_worker";
    process.env.FAKE_ORCA_WORKERS = JSON.stringify([
      ...Array.from({ length: 100 }, (_, index) => ({
        dispatchStatus: "dispatched",
        agentTerminalHandle: `term_other_${index}`,
      })),
      ...JSON.parse(heldWorkers),
    ]);
    expect(
      await runner().finishTask({
        outcome: "completed",
        summary: "Done",
        result: "Done.",
      }),
    ).toEqual({ runId: "run_7", taskId: "task_3" });
  });

  it("refuses to finish when its terminal holds no dispatched task and sends nothing", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_idle";
    process.env.FAKE_ORCA_WORKERS = heldWorkers;
    await expect(
      runner().finishTask({
        outcome: "completed",
        summary: "Done",
        result: "Done.",
      }),
    ).rejects.toMatchObject({ code: "no_held_task" });
    expect((await calls()).map((call) => call.args[1])).toEqual([
      "worker-list",
    ]);
  });

  it("keeps Orca's refusal code when it exits before reading the result", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_worker";
    process.env.FAKE_ORCA_WORKERS = heldWorkers;
    process.env.FAKE_ORCA_FAIL = "orchestration send=dispatch_inactive";
    await expect(
      runner().finishTask({
        outcome: "completed",
        summary: "Done",
        result: "x".repeat(2 * 1024 * 1024),
      }),
    ).rejects.toMatchObject({ code: "dispatch_inactive" });
  });

  it("asks the coordinator from the worker's terminal and answers the question's id", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_worker";
    expect(await runner().askCoordinator("Which base branch?")).toEqual({
      questionId: "msg_question",
    });
    const [asked] = await calls();
    expect(asked?.args).toEqual([
      "orchestration",
      "ask",
      "--from",
      "term_worker",
      "--question",
      "Which base branch?",
      "--json",
    ]);
  });

  it("answers a question from the coordinator's terminal with the answer on stdin", async () => {
    process.env.ORCA_TERMINAL_HANDLE = "term_coord";
    await runner().answerQuestion({
      runId: "run_7",
      questionId: "msg_31",
      answer: "Base on main.",
    });
    const [replied] = await calls();
    expect(replied?.args).toEqual([
      "orchestration",
      "reply",
      "--from",
      "term_coord",
      "--id",
      "msg_31",
      "--run",
      "run_7",
      "--body-file",
      "-",
      "--json",
    ]);
    expect(replied?.stdin).toBe("Base on main.");
    expect(replied?.terminalHandle).toBe("term_coord");
  });

  it.each([
    [
      "orchestration worker-start",
      () =>
        runner().startWorker({
          runId: "run_7",
          taskId: "task_2",
          agent: null,
          model: null,
          effort: null,
        }),
    ],
    ["orchestration check", () => runner().waitForWorkers("run_7", 1000)],
    ["orchestration ask", () => runner().askCoordinator("Why?")],
    [
      "orchestration reply",
      () =>
        runner().answerQuestion({
          runId: "run_7",
          questionId: "msg_31",
          answer: "Yes.",
        }),
    ],
  ])("throws Orca's code when it refuses %s", async (command, call) => {
    process.env.FAKE_ORCA_FAIL = `${command}=dispatch_inactive`;
    const refusal = call();
    await expect(refusal).rejects.toBeInstanceOf(RunnerError);
    await expect(refusal).rejects.toThrow(
      `orca ${command} failed with dispatch_inactive`,
    );
  });

  it.each([
    ["ownSession", () => Promise.resolve().then(() => runner().ownSession())],
    ["addTasks", () => runner().addTasks("run_7", [])],
    [
      "startWorker",
      () =>
        runner().startWorker({
          runId: "run_7",
          taskId: "task_2",
          agent: null,
          model: null,
          effort: null,
        }),
    ],
    ["waitForWorkers", () => runner().waitForWorkers("run_7", 1000)],
    [
      "finishTask",
      () =>
        runner().finishTask({
          outcome: "completed",
          summary: "s",
          result: "r",
        }),
    ],
    ["askCoordinator", () => runner().askCoordinator("Why?")],
    [
      "answerQuestion",
      () =>
        runner().answerQuestion({
          runId: "run_7",
          questionId: "msg_31",
          answer: "Yes.",
        }),
    ],
  ])(
    "%s outside an Orca terminal refuses with no_runner_session and calls nothing",
    async (_name, call) => {
      delete process.env.ORCA_TERMINAL_HANDLE;
      await expect(call()).rejects.toMatchObject({
        code: "no_runner_session",
        message: expect.stringContaining("runs in no runner session"),
      });
      await expect(readFile(log, "utf8")).rejects.toThrow();
    },
  );
});

it.each([
  ["claude", "claude --model 'custom' --effort 'high'"],
  ["codex", "codex -m 'custom' -c 'model_reasoning_effort=\"high\"'"],
  ["agy", "agy --model 'custom' --effort 'high' -i"],
])("starts %s with its companion flags", async (agent, command) => {
  await runner().launchCompanion({
    session: "term_watch",
    workspace: "/repo",
    agent,
    model: "custom",
    effort: "high",
    prompt: "Watch",
  });
  expect((await calls())[1]?.args[7]).toBe(`cd '/repo' && ${command} 'Watch'`);
});

it("keeps the companion selection when a split is unavailable", async () => {
  process.env.FAKE_ORCA_FAIL = "terminal split=invalid_argument";
  process.env.FAKE_ORCA_FAIL_MESSAGE = "Unknown command: terminal split";
  await runner().launchCompanion({
    session: "term_watch",
    workspace: "/repo",
    agent: "claude",
    model: "custom",
    effort: "low",
    prompt: "Watch",
  });
  expect((await calls())[2]?.args.slice(6, 12)).toEqual([
    "--agent",
    "claude",
    "--model",
    "custom",
    "--effort",
    "low",
  ]);
});
