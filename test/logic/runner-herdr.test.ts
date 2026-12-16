import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// The pane's mod sets the label the runner reads; the fixture takes the mod's name for it.
import { spaceLabel } from "../../src/host/herdr-app/mod/connection.js";
import {
  RunnerError,
  type RunPlan,
} from "../../src/logic/runner.contract/index.ts";
import { hcCli } from "../../src/logic/runner.herdr/index.ts";
import { restoreEnv } from "../restore-env.ts";
import { writeExecutable } from "../windows-launcher/index.ts";
import { herdrRunnerOver } from "./herdr-runner.ts";

// Runs the herdr runner against test/fake-hc/hc, whose terminals live in a state file the test
// reads and changes, and against fixture session files of claude and codex.

let dir: string;
const saved = { ...process.env };
const agentPath = process.env.PATH;
const workdir = "/work/repo";

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "oxolotl-herdr-"));
  process.env.FAKE_HC_STATE = join(dir, "hc.json");
  process.env.FAKE_HC_LOG = join(dir, "calls.jsonl");
  process.env.FAKE_HC_NOW = "2026-12-07T08:00:00.000Z";
  process.env.HC_TERMINAL_ID = "t_coordinator";
  process.env.PATH = ["/agents/bin", agentPath].join(delimiter);
  process.env.CLAUDE_CONFIG_DIR = join(dir, "claude");
  process.env.CODEX_HOME = join(dir, "codex");
});

afterEach(async () => {
  restoreEnv(saved);
  // A fake hc of a rejected wait can still write into dir while it is removed.
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const plan: RunPlan = {
  items: ["release-1/010-a"],
  objective: "release-1/010-a: A",
  place: { kind: "checkout", path: workdir, branch: "main" },
  tasks: [
    {
      key: "build",
      title: "release-1/010-a build",
      brief: "/oxolotl\n\nBuild it.",
      deps: [],
    },
    {
      key: "verify",
      title: "release-1/010-a verify",
      brief: "/oxolotl\n\nVerify it.",
      deps: [],
    },
  ],
};

type Terminal = Record<string, unknown>;
type HcState = { next: number; terminals: Record<string, Terminal> };

async function hcState(): Promise<HcState> {
  return JSON.parse(await readFile(join(dir, "hc.json"), "utf8"));
}

async function changeTerminal(address: string, change: Terminal) {
  const state = await hcState();
  state.terminals[address] = { ...state.terminals[address], ...change };
  await writeFile(join(dir, "hc.json"), JSON.stringify(state));
}

async function runCalls(): Promise<string[][]> {
  return (await readFile(join(dir, "calls.jsonl"), "utf8"))
    .split("\n")
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { args: string[] }).args)
    .filter((args) => args[0] === "run");
}

/** A run whose build went to claude (t1) and whose verify went to codex (t2). */
async function startedRun() {
  const runner = herdrRunnerOver(dir);
  const { runId, tasks } = await runner.create(plan);
  const [build, verify] = tasks.map((task) => task.taskId) as [string, string];
  await runner.startWorker({
    runId,
    taskId: build,
    agent: "claude",
    model: "sonnet",
    effort: "low",
  });
  await runner.startWorker({
    runId,
    taskId: verify,
    agent: "codex",
    model: "gpt-6.2-sol",
    effort: "high",
  });
  return { runner, runId, build, verify };
}

const at = (time: string) => `2026-12-07T08:${time}.000Z`;

async function claudeSession() {
  const folder = join(dir, "claude/projects/-work-repo");
  await mkdir(folder, { recursive: true });
  const user = (time: string, content: string) => ({
    type: "user",
    cwd: workdir,
    timestamp: at(time),
    origin: { kind: "human" },
    message: { role: "user", content },
  });
  const assistant = (time: string, id: string, usage: object) => ({
    type: "assistant",
    cwd: workdir,
    timestamp: at(time),
    message: { id, model: "claude-sonnet-5-5", role: "assistant", usage },
  });
  const rows = [
    user(
      "00:05",
      "<command-message>oxolotl</command-message>\n<command-name>/oxolotl</command-name>\n<command-args>Build it.</command-args>",
    ),
    assistant("01:00", "m1", {
      input_tokens: 100,
      output_tokens: 20,
      cache_creation_input_tokens: 5,
      cache_read_input_tokens: 50,
    }),
    user("02:00", '<hc from="t_coordinator">Use the fixture.</hc>'),
    user("03:00", "keep the tests"),
    assistant("05:05", "m2", {
      input_tokens: 10,
      output_tokens: 30,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 40,
    }),
  ];
  await writeFile(
    join(folder, "session.jsonl"),
    `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`,
  );
}

async function codexSession() {
  const folder = join(dir, "codex/sessions/2026/12/07");
  await mkdir(folder, { recursive: true });
  const said = (time: string, text: string) => ({
    type: "response_item",
    timestamp: at(time),
    payload: {
      type: "message",
      role: "user",
      content: [{ type: "input_text", text }],
    },
  });
  const rows = [
    {
      type: "session_meta",
      timestamp: at("00:01"),
      payload: { cwd: workdir, source: "cli" },
    },
    said("00:02", "<environment_context>cwd</environment_context>"),
    said("00:03", "$oxolotl\n\nVerify it."),
    said("02:00", "look at the edge case"),
    {
      type: "event_msg",
      timestamp: at("04:03"),
      payload: {
        type: "token_count",
        info: {
          total_token_usage: {
            input_tokens: 300,
            output_tokens: 40,
            cached_input_tokens: 100,
            cache_write_input_tokens: 0,
          },
        },
      },
    },
  ];
  await writeFile(
    join(folder, "rollout-2026-12-07T08-00-01-verify.jsonl"),
    `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`,
  );
}

describe("herdr runner", () => {
  it("starts each worker as a child of the coordinator in a tab of its space, with agent, model, effort and the brief in the agent's skill syntax", async () => {
    await writeFile(
      join(dir, "hc.json"),
      JSON.stringify({
        next: 1,
        terminals: {
          t_coordinator: { labels: { "herdr.space": "sp_1" } },
        },
      }),
    );
    await startedRun();
    const tab = expect.stringMatching(/^herdr\.tab=oxo-[0-9a-f]{8}$/);
    const path = `PATH=${process.env.PATH}`;
    expect(await runCalls()).toEqual([
      [
        "run",
        "--bg",
        "--json",
        "--cwd",
        workdir,
        "--no-notify",
        "--label",
        "herdr.space=sp_1",
        "--label",
        tab,
        "--label",
        "oxo.agent=claude",
        "--label",
        "oxo.model=sonnet",
        "--label",
        "oxo.effort=low",
        "--",
        "env",
        path,
        "claude",
        "--model",
        "sonnet",
        "--effort",
        "low",
        "/oxolotl\n\nBuild it.",
      ],
      [
        "run",
        "--bg",
        "--json",
        "--cwd",
        workdir,
        "--no-notify",
        "--label",
        "herdr.space=sp_1",
        "--label",
        tab,
        "--label",
        "oxo.agent=codex",
        "--label",
        "oxo.model=gpt-6.2-sol",
        "--label",
        "oxo.effort=high",
        "--",
        "env",
        path,
        "codex",
        "--no-daemon",
        "-m",
        "gpt-6.2-sol",
        "-c",
        'model_reasoning_effort="high"',
        "$oxolotl\n\nVerify it.",
      ],
    ]);
  });

  it("starts the coordinator on its own, so it outlives the shell that started the run", async () => {
    const runner = herdrRunnerOver(dir);
    const started = await runner.startCoordinator({
      runId: "run_1",
      worktree: workdir,
      agent: null,
      model: null,
      effort: null,
      brief: "Coordinate.",
    });
    expect(started).toEqual({ handle: "t1" });
    const [call] = await runCalls();
    expect(call?.slice(0, 6)).toEqual([
      "run",
      "--bg",
      "--json",
      "--cwd",
      workdir,
      "--no-parent",
    ]);
    expect(call?.slice(-2)).toEqual(["claude", "Coordinate."]);
  });

  // The server of the views stays out of the app's tabs, so it names its space in a label of its own.
  it("starts a session in the space a server outside the app's tabs serves", async () => {
    await writeFile(
      join(dir, "hc.json"),
      JSON.stringify({
        next: 1,
        terminals: { t_coordinator: { labels: { [spaceLabel]: "sp_1" } } },
      }),
    );
    await herdrRunnerOver(dir).launchAgent({
      workspace: workdir,
      agent: null,
      model: null,
      effort: null,
      prompt: "Shape it.",
    });
    const [call] = await runCalls();
    expect(call).toContain("herdr.space=sp_1");
  });

  it("refuses an agent it cannot start", async () => {
    const runner = herdrRunnerOver(dir);
    const { runId, tasks } = await runner.create(plan);
    await expect(
      runner.startWorker({
        runId,
        taskId: tasks[0]?.taskId ?? "",
        agent: "agy",
        model: null,
        effort: null,
      }),
    ).rejects.toThrow(
      "The herdr runner starts claude and codex, not antigravity.",
    );
  });

  it("reports agent, model, effort, tokens and duration of a claude and a codex task from their session files", async () => {
    const { runner, runId, build, verify } = await startedRun();
    await claudeSession();
    await codexSession();
    expect(await runner.taskExecutions(runId, [build, verify])).toEqual(
      new Map([
        [
          build,
          {
            agent: "claude",
            model: "claude-sonnet-5-5",
            effort: "low",
            inputTokens: 110,
            outputTokens: 50,
            cacheReadTokens: 90,
            cacheWriteTokens: 5,
            cost: {
              unavailable:
                "agent did not report a cost attributable to the task",
            },
            durationMs: 300_000,
            userMessages: 1,
          },
        ],
        [
          verify,
          {
            agent: "codex",
            model: "gpt-6.2-sol",
            effort: "high",
            inputTokens: 200,
            outputTokens: 40,
            cacheReadTokens: 100,
            cacheWriteTokens: 0,
            cost: { unavailable: "agent did not report costs" },
            durationMs: 240_000,
            userMessages: 1,
          },
        ],
      ]),
    );
  });

  it("lists what the user typed into a task's session, without the brief and without hc's text", async () => {
    const { runner, runId, build, verify } = await startedRun();
    await claudeSession();
    await codexSession();
    expect(await runner.userMessages(runId, [build, verify, "task_9"])).toEqual(
      new Map([
        [build, [{ at: "2026-12-07T08:03:00.000Z", text: "keep the tests" }]],
        [
          verify,
          [{ at: "2026-12-07T08:02:00.000Z", text: "look at the edge case" }],
        ],
        ["task_9", { unavailable: "no worker took the task" }],
      ]),
    );
  });

  it("reports a task whose session file is missing as unavailable, with the folder it looked in", async () => {
    const { runner, runId, build } = await startedRun();
    const unavailable = {
      unavailable: `no session file of claude that starts with the task's brief under ${join(dir, "claude", "projects", "-work-repo")}`,
    };
    expect((await runner.taskExecutions(runId, [build])).get(build)).toEqual({
      agent: "claude",
      model: unavailable,
      effort: unavailable,
      inputTokens: unavailable,
      outputTokens: unavailable,
      cacheReadTokens: unavailable,
      cacheWriteTokens: unavailable,
      cost: unavailable,
      durationMs: unavailable,
      userMessages: unavailable,
    });
    expect((await runner.userMessages(runId, [build])).get(build)).toEqual(
      unavailable,
    );
  });

  it.each([
    [
      "asks the user",
      {
        status: { state: "blocked", kind: "question", msg: "answer: Go on?" },
        turn: 2,
      },
      {
        kind: "blocked",
        summary: "Worker asks the user",
        reason:
          "The session t1 waits for the user: blocked: question: answer: Go on?",
      },
    ],
    [
      "ended its turn",
      { status: { state: "done" }, turn: 2 },
      { kind: "blocked", summary: "Worker stopped without reporting" },
    ],
    [
      "exited",
      { state: "finished", exit_code: 129, status: null },
      {
        kind: "failed",
        summary: "Worker session ended",
        result:
          "The session t1 ended without finishing the task task_1: its program exited with code 129",
      },
    ],
  ])(
    "tells the waiting coordinator of a worker that %s",
    async (_, terminal, event) => {
      const { runner, runId } = await startedRun();
      await changeTerminal("t1", terminal);
      expect(await runner.waitForWorkers(runId, 2000)).toEqual([
        expect.objectContaining({ taskId: "task_1", ...event }),
      ]);
    },
  );

  it("counts an agent idle before its first turn as working", async () => {
    const { runner, runId } = await startedRun();
    await changeTerminal("t1", { status: { state: "idle" }, turn: 0 });
    expect(await runner.waitForWorkers(runId, 1)).toEqual([]);
  });

  it("reads the states afresh when the core restarted during the wait", async () => {
    const { runner, runId } = await startedRun();
    process.env.FAKE_HC_WAIT_UNAVAILABLE = "t1";
    expect(await runner.waitForWorkers(runId, 1500)).toEqual([
      expect.objectContaining({ kind: "failed", taskId: "task_1" }),
    ]);
  });

  it("reports an unexpected terminal state to the waiting coordinator", async () => {
    const { runner, runId } = await startedRun();
    await changeTerminal("t1", { state: "unknown" });
    await expect(runner.waitForWorkers(runId, 1500)).rejects.toThrow(
      "hc get answered without a known terminal state (got unknown)",
    );
  });

  it.each([
    ["timeout", { reason: "timeout" }, []],
    [
      "unrecognized reply",
      { reason: "children" },
      "hc wait answered without a message, a timeout or a children array",
    ],
  ] as const)("handles a wait %s", async (_, answer, result) => {
    const { runner, runId } = await startedRun();
    process.env.FAKE_HC_WAIT_ANSWER = JSON.stringify(answer);
    const wait = runner.waitForWorkers(runId, 1000);
    if (typeof result === "string") {
      await expect(wait).rejects.toThrow(result);
    } else {
      expect(await wait).toEqual(result);
    }
  });

  it.each([
    ["live", { state: "live" }, false],
    ["finished", { state: "finished", exit_code: 0 }, true],
  ])(
    "counts a %s coordinator terminal as closed: %s",
    async (_, terminal, closed) => {
      await writeFile(
        join(dir, "hc.json"),
        JSON.stringify({ next: 1, terminals: { t7: terminal } }),
      );
      expect(await herdrRunnerOver(dir).coordinatorClosed("t7")).toBe(closed);
    },
  );

  it("counts a coordinator terminal the core no longer knows as closed", async () => {
    expect(await herdrRunnerOver(dir).coordinatorClosed("t404")).toBe(true);
  });

  it.each([
    [
      ["run", "--cwd", "/work", "--", "claude", "the secret brief"],
      "hc run --cwd /work",
    ],
    [["get", "t1", "--json"], "hc get t1 --json"],
  ])(
    "names the command up to --, the exit code and hc's output when %j answers no JSON",
    async (args, command) => {
      const stub = join(dir, "broken-hc");
      writeExecutable(stub, "#!/bin/sh\necho 'core is gone' >&2\nexit 7\n");

      await expect(hcCli(stub)(args)).rejects.toThrow(
        new RunnerError(
          "runner_answer_unreadable",
          `${command} answered no JSON (exit code 7): core is gone. Check that ${stub} is herdr-core's CLI; docs/herdr-facts.md names the measured answers.`,
        ),
      );
    },
  );
});

it.each(["t9", null])(
  "keeps the companion selection for split result %s",
  async (handle) => {
    await writeFile(
      join(dir, "hc.json"),
      JSON.stringify({
        next: 9,
        terminals: {
          t_coordinator: { labels: { "herdr.space": "space" } },
          t1: { state: "live", status: { app: "claude-code", state: "done" } },
        },
      }),
    );
    let splitWords: string[] = [];
    const runner = herdrRunnerOver(dir, workdir, async (_session, argv) => {
      splitWords = argv;
      return handle;
    });
    const launched = await runner.launchCompanion({
      session: "t1",
      agent: "codex",
      model: "custom",
      effort: "high",
      workspace: workdir,
      prompt: "Watch",
    });
    const words = launched.beside ? splitWords : (await runCalls())[0];
    expect(launched.beside).toBe(handle !== null);
    expect(words?.slice(-7)).toEqual([
      "codex",
      "--no-daemon",
      "-m",
      "custom",
      "-c",
      'model_reasoning_effort="high"',
      "Watch",
    ]);
  },
);
