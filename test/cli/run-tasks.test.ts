import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects } from "./project.ts";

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

let calls = 0;

function oxo(args: string[], env: Record<string, string> = {}) {
  const log = join(project("run"), `.orca-task-calls-${++calls}.jsonl`);
  const result = spawnSync("node", [cli, "run", ...args], {
    cwd: project("run"),
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${fakeOrcaDir}:${process.env.PATH}`,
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
          subject: "Question",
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
      [
        command,
        "run_1",
        "task_3",
        "--summary",
        "Reviewed",
        "--result",
        "Two findings.",
        "--json",
      ],
      { ORCA_TERMINAL_HANDLE: "term_worker" },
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
    [
      "send",
      ["complete", "run_1", "task_3", "--summary", "Done", "--result", "r"],
    ],
    [
      "send",
      ["fail", "run_1", "task_3", "--summary", "Failed", "--result", "r"],
    ],
    ["ask", ["ask", "Why?"]],
  ])("exits 1 with Orca's code when it refuses %s for %j", (command, args) => {
    const result = oxo(args, {
      ORCA_TERMINAL_HANDLE: "term_worker",
      FAKE_ORCA_FAIL: `orchestration ${command}=dispatch_inactive`,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      `orca orchestration ${command} failed with dispatch_inactive`,
    );
  });

  it("exit 1 naming the missing runner session outside an Orca terminal", () => {
    const result = oxo(["wait", "run_1"], { ORCA_TERMINAL_HANDLE: "" });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("runs in no runner session");
  });

  it.each([
    [["complete", "run_1", "task_3", "--result", "r"]],
    [["wait", "run_1", "--timeout", "soon"]],
    [["dispatch", "run_1"]],
  ])("exit 2 with the usage for %j", (args) => {
    const result = oxo(args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Usage: oxo run complete <run> <task>");
  });

  it("are listed in oxo --help", () => {
    const help = spawnSync("node", [cli, "--help"], {
      encoding: "utf8",
    }).stdout;
    for (const synopsis of [
      "oxo run ready <run> [--json]",
      "oxo run dispatch <run> <task> [--agent <agent>] [--model <model>] [--effort <effort>] [--json]",
      "oxo run wait <run> [--timeout <seconds>] [--json]",
      "oxo run complete <run> <task> --summary <line> --result <text> [--json]",
      "oxo run fail <run> <task> --summary <line> --result <text> [--json]",
      "oxo run ask <question> [--json]",
      "oxo run advance <id> [--pipeline <name>] [--run <run>] [--json]",
    ])
      expect(help).toContain(synopsis);
  });
});
