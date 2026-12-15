import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects, pathWith } from "./project.ts";

// The task commands of a run against test/fake-orca, first on PATH as `orca` is in an Orca
// terminal; the runner's own tests hold each call and answer, these the wiring of the CLI.
const project = fixtureProjects("run");
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");

const run = {
  id: "run_1",
  objective: "030-unmet: Unmet story",
  tasks: [
    { id: "task_1", status: "completed", title: "030-unmet build" },
    { id: "task_2", status: "ready", title: "030-unmet verify" },
    {
      id: "task_3",
      status: "dispatched",
      title: "030-unmet review",
      assignee: "term_worker",
      dispatchId: "dispatch_3",
    },
  ],
};

const heldWorker = JSON.stringify([
  {
    taskId: "task_3",
    dispatchId: "dispatch_3",
    runId: "run_1",
    dispatchStatus: "dispatched",
    agentTerminalHandle: "term_worker",
  },
]);

let calls = 0;

function oxo(args: string[], env: Record<string, string> = {}) {
  const log = join(project("run"), `.orca-task-calls-${++calls}.jsonl`);
  const result = spawnSync("node", [cli, "run", ...args], {
    cwd: project("run"),
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: pathWith(fakeOrcaDir),
      FAKE_ORCA_LOG: log,
      FAKE_ORCA_RUNS: JSON.stringify([run]),
      ORCA_TERMINAL_HANDLE: "term_self",
      ...env,
    },
  });
  const sent = () =>
    readFileSync(log, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => (JSON.parse(line) as { args: string[] }).args);
  return { ...result, sent };
}

describe("task commands of a run --json", () => {
  it("run ready lists the ready tasks", () => {
    const result = oxo(["ready", "run_1", "--json"]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      tasks: [{ taskId: "task_2", title: "030-unmet verify" }],
    });
  });

  it("run dispatch starts a worker with the given settings", () => {
    const result = oxo([
      "dispatch",
      "run_1",
      "task_2",
      "--agent",
      "codex",
      "--model",
      "gpt-6.2-sol",
      "--effort",
      "low",
      "--json",
    ]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      taskId: "task_2",
    });
    expect(result.sent()[0]).toEqual(
      expect.arrayContaining([
        "worker-start",
        "--agent",
        "codex",
        "--model",
        "gpt-6.2-sol",
        "--effort",
        "low",
      ]),
    );
  });

  it("run wait answers the workers' news with --timeout in milliseconds to Orca", () => {
    const result = oxo(["wait", "run_1", "--timeout", "30", "--json"], {
      FAKE_ORCA_MAIL: JSON.stringify([
        {
          id: "msg_1",
          type: "question",
          from: "term_worker",
          body: "Which base?",
          payload: { taskId: "task_3" },
        },
      ]),
    });
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      events: [
        {
          kind: "asking",
          taskId: "task_3",
          questionId: "msg_1",
          question: "Which base?",
        },
      ],
    });
    expect(result.sent()[0]).toEqual(
      expect.arrayContaining(["--timeout-ms", "30000"]),
    );
  });

  it.each([
    ["complete", "completed", "succeeded"],
    ["fail", "failed", "failed"],
  ])("run %s reports the task as %s", (command, outcome, orcaOutcome) => {
    const result = oxo(
      [command, "--summary", "Reviewed", "--result", "Two findings.", "--json"],
      { ORCA_TERMINAL_HANDLE: "term_worker", FAKE_ORCA_WORKERS: heldWorker },
    );
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      taskId: "task_3",
      outcome,
    });
    expect(result.sent()[1]).toEqual(
      expect.arrayContaining(["worker_done", "--outcome", orcaOutcome]),
    );
  });

  it("run answer replies to the question with the answer", () => {
    const result = oxo([
      "answer",
      "run_1",
      "msg_31",
      "Base on main.",
      "--json",
    ]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      runId: "run_1",
      questionId: "msg_31",
    });
    expect(result.sent()[0]).toEqual(
      expect.arrayContaining(["reply", "--id", "msg_31", "--run", "run_1"]),
    );
  });

  it("reads both points after the worker leaves, scoped to the run", () => {
    const worker = { ORCA_TERMINAL_HANDLE: "term_worker" };
    for (const kind of ["choice", "action"]) {
      const result = oxo(
        ["point", "030-unmet", kind, "Check lists", "Two items", "--json"],
        worker,
      );
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
    }
    const result = oxo(["points", "run_1", "--json"], {
      FAKE_ORCA_RUNS: "[]",
      ORCA_TERMINAL_HANDLE: "",
    });
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      points: [
        {
          kind: "choice",
          text: "Check lists",
          reason: "Two items",
          item: "030-unmet",
          step: "review",
          run: "run_1",
        },
        {
          kind: "action",
          text: "Check lists",
          reason: "Two items",
          item: "030-unmet",
          step: "review",
          run: "run_1",
        },
      ],
    });
    expect(
      JSON.parse(oxo(["points", "run_2", "--json"]).stdout).points,
    ).toEqual([]);
  });

  it.each([
    ["choice", "Do it"],
    ["action", "Do it", " "],
    ["explanation", "Do it", "Why"],
  ])("refuses an invalid point %s %s %s without writing", (...args) => {
    const before = oxo(["points", "run_1", "--json"]).stdout;
    const result = oxo(["point", "030-unmet", ...args], {
      ORCA_TERMINAL_HANDLE: "term_worker",
    });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("choice|action");
    expect(oxo(["points", "run_1", "--json"]).stdout).toBe(before);
  });

  it("run ask answers the question's id", () => {
    const result = oxo(["ask", "Which base branch?", "--json"]);
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      questionId: "msg_question",
    });
  });
});

describe("task commands of a run", () => {
  it.each([
    ["task-list", ["ready", "run_1"]],
    ["worker-start", ["dispatch", "run_1", "task_2"]],
    ["check", ["wait", "run_1"]],
    ["send", ["complete", "--summary", "Done", "--result", "r"]],
    ["send", ["fail", "--summary", "Failed", "--result", "r"]],
    ["ask", ["ask", "Why?"]],
    ["reply", ["answer", "run_1", "msg_31", "Yes."]],
  ])("exits 1 with Orca's code when it refuses %s for %j", (command, args) => {
    const result = oxo(args, {
      ORCA_TERMINAL_HANDLE: "term_worker",
      FAKE_ORCA_WORKERS: heldWorker,
      FAKE_ORCA_FAIL: `orchestration ${command}=dispatch_inactive`,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      `orca orchestration ${command} failed with dispatch_inactive`,
    );
  });

  it("exit 1 naming both runners outside a runner's terminal", () => {
    const result = oxo(["wait", "run_1"], { ORCA_TERMINAL_HANDLE: "" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "Run oxo in a terminal of the herdr app or of Orca.",
    );
  });

  it.each([
    [["complete", "--result", "r"]],
    [["wait", "run_1", "--timeout", "soon"]],
    [["dispatch", "run_1"]],
  ])("exit 2 with the usage for %j", (args) => {
    const result = oxo(args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Usage: oxo run complete --summary");
  });

  it("are listed in oxo --help", () => {
    const help = spawnSync("node", [cli, "--help"], {
      encoding: "utf8",
    }).stdout;
    for (const synopsis of [
      "oxo run ready <run> [--json]",
      "oxo run dispatch <run> <task> [--agent <agent>] [--model <model>] [--effort <effort>] [--json]",
      "oxo run wait <run> [--timeout <seconds>] [--json]",
      "oxo run complete --summary <line> --result <text> [--json]",
      "oxo run fail --summary <line> --result <text> [--json]",
      "oxo run ask <question> [--json]",
      "oxo run answer <run> <question> <answer> [--json]",
      "oxo run advance <id> [--pipeline <name>] [--run <run>] [--json]",
    ])
      expect(help).toContain(synopsis);
  });
});
