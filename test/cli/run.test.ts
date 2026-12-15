import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cli, fixtureProjects, pathWith } from "./project.ts";

// Runs the built CLI with test/fake-orca first on PATH, as `orca` is in an Orca terminal. `run
// start`, `run verify` and `run merge` have their own tests in run-start.test.ts.
const project = fixtureProjects("run");
const fakeOrcaDir = join(import.meta.dirname, "../fake-orca");

/** Runs advance in the coordinator's Orca terminal term_9, or with `outside` in no Orca terminal. */
function runAdvance(
  log: string,
  args: string[],
  runs: unknown[],
  place: "coordinator" | "outside" = "coordinator",
) {
  return spawnSync("node", [cli, "run", "advance", ...args], {
    cwd: project("run"),
    encoding: "utf8",
    env: {
      ...process.env,
      ORCA_TERMINAL_HANDLE: place === "coordinator" ? "term_9" : "",
      PATH: pathWith(fakeOrcaDir),
      FAKE_ORCA_LOG: log,
      FAKE_ORCA_RUNS: JSON.stringify(runs),
    },
  });
}

const committer = {
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

function runDefer(args: string[], runs: unknown[]) {
  return runEnd(["defer", ...args], runs);
}

function runEnd(args: string[], runs: unknown[]) {
  return spawnSync("node", [cli, "run", ...args], {
    cwd: project("run"),
    encoding: "utf8",
    env: {
      ...process.env,
      ...committer,
      PATH: pathWith(fakeOrcaDir),
      FAKE_ORCA_LOG: freshLog(),
      FAKE_ORCA_RUNS: JSON.stringify(runs),
    },
  });
}

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: project("run"), encoding: "utf8" }).trim();

const runOfUnmetAtLimit = [
  {
    id: "run_1",
    objective: "030-unmet: Unmet story",
    tasks: [
      { id: "task_1", status: "completed", title: "030-unmet build" },
      { id: "task_2", status: "completed", title: "030-unmet verify" },
      { id: "task_3", status: "completed", title: "030-unmet fix-1" },
      { id: "task_4", status: "completed", title: "030-unmet verify-1" },
      { id: "task_5", status: "completed", title: "030-unmet fix-2" },
      { id: "task_6", status: "completed", title: "030-unmet verify-2" },
    ],
  },
];

const runOfUnmet = [
  {
    id: "run_1",
    objective: "030-unmet: Unmet story",
    tasks: [
      { id: "task_1", status: "completed", title: "030-unmet build" },
      { id: "task_2", status: "completed", title: "030-unmet verify" },
    ],
  },
];

let calls = 0;
const freshLog = () => join(project("run"), `.orca-calls-${++calls}.jsonl`);

describe("run advance --json", () => {
  it("matches the snapshot of schema version 1 for a fix round", async () => {
    const result = runAdvance(freshLog(), ["030-unmet", "--json"], runOfUnmet);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    await expect(result.stdout).toMatchFileSnapshot(
      "__snapshots__/run-advance.json",
    );
  });

  it("adds the fix task and the verify task from the coordinator's terminal without --from", () => {
    const log = freshLog();
    runAdvance(log, ["030-unmet", "--json"], runOfUnmet);
    const tasks = readFileSync(log, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => (JSON.parse(line) as { args: string[] }).args)
      .filter((args) => args[1] === "task-create");
    expect(tasks.map((args) => args[args.indexOf("--task-title") + 1])).toEqual(
      ["030-unmet fix-1", "030-unmet verify-1"],
    );
    expect(tasks[0]).toEqual(expect.arrayContaining(["--run", "run_1"]));
  });

  it("reports done for a verified story without a run and adds no task", () => {
    const log = freshLog();
    const result = runAdvance(log, ["040-verified", "--json"], []);
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      story: "040-verified",
      outcome: "done",
      coach: null,
      mergeSkill: null,
    });
    expect(readFileSync(log, "utf8")).not.toContain("task-create");
  });

  it("reports tasks_open for a verified story while a later verify step is open", () => {
    const result = runAdvance(
      freshLog(),
      ["040-verified", "--json"],
      [
        {
          id: "run_1",
          objective: "040-verified: Verified story",
          tasks: [
            { id: "task_1", status: "completed", title: "040-verified build" },
            { id: "task_2", status: "completed", title: "040-verified verify" },
            { id: "task_3", status: "pending", title: "040-verified review" },
          ],
        },
      ],
    );
    expect(result.stderr).toBe("");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      story: "040-verified",
      outcome: "tasks_open",
      openTasks: ["040-verified review"],
    });
  });
});

describe("run advance", () => {
  it("exits 1 naming both runners outside a runner's terminal and adds no task", () => {
    const log = freshLog();
    const result = runAdvance(log, ["030-unmet"], runOfUnmet, "outside");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      "This terminal belongs to no runner: neither HC_TERMINAL_ID (a terminal of the herdr app) nor ORCA_TERMINAL_HANDLE (an Orca terminal) is set.",
    );
    expect(existsSync(log)).toBe(false);
  });

  it("exits 1 for a story without a run", () => {
    const result = runAdvance(freshLog(), ["030-unmet"], []);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("There is no run of 030-unmet");
  });
});

describe("run defer", () => {
  it("commits the end report while a fix round is open", () => {
    const [run] = runOfUnmet;
    if (run === undefined) throw new Error("Missing run fixture");
    const result = runDefer(
      ["030-unmet", "--json"],
      [
        {
          ...run,
          tasks: [
            ...run.tasks,
            {
              id: "task_3",
              status: "dispatched",
              assignee: "term_3",
              title: "030-unmet fix-1",
            },
            { id: "task_4", status: "pending", title: "030-unmet verify-1" },
          ],
        },
      ],
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ rounds: 1 });
    expect(git("show", "HEAD:.oxolotl/runs/030-unmet.md")).toContain(
      "task_3 030-unmet fix-1 (open)",
    );
  });

  it("commits the end report alone on the branch of the run's worktree", () => {
    const result = runDefer(["030-unmet", "--json"], runOfUnmetAtLimit);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    const head = git("rev-parse", "HEAD");
    expect(JSON.parse(result.stdout)).toEqual({
      schemaVersion: 1,
      story: "030-unmet",
      runId: "run_1",
      rounds: 2,
      report: { file: ".oxolotl/runs/030-unmet.md", commit: head },
    });
    expect(git("show", "--name-only", "--format=", "HEAD")).toBe(
      ".oxolotl/runs/030-unmet.md",
    );
    const report = git("show", "HEAD:.oxolotl/runs/030-unmet.md");
    expect(report).toContain(
      "- [ ] Open criterion\n  - unmet: the open criterion still fails",
    );
    expect(report).toContain("- Fix rounds: 2 of 2");
    expect(report).toContain("- task_6 030-unmet verify-2 (completed)");
  });

  it("shows in the help", () => {
    expect(
      execFileSync("node", [cli, "run", "defer", "--help"], {
        encoding: "utf8",
      }),
    ).toContain("run defer <id> [--pipeline <name>] [--run <run>] [--json]");
  });
});

describe("run finish", () => {
  it("replaces a prior deferral with the user's stop and keeps verifier findings", () => {
    const reportFile = join(project("run"), ".oxolotl/runs/030-unmet.md");
    const [run] = runOfUnmet;
    if (run === undefined) throw new Error("Missing run fixture");
    expect(runDefer(["030-unmet"], [run]).status).toBe(0);
    const previous = readFileSync(reportFile, "utf8");
    const findings = "# Findings\n\n- Review found a regression.\n\n";
    writeFileSync(
      reportFile,
      previous.replace("# Run report of 030-unmet\n\n", findings),
    );
    const result = runEnd(
      ["finish", "030-unmet", "run_1", "stopped", "--json"],
      [run],
    );
    expect(result.status).toBe(0);
    const report = readFileSync(reportFile, "utf8");
    expect(report).toContain("### Worker points\n\n(none)");
    expect(report.startsWith(findings)).toBe(true);
    expect(report).toContain(
      "- Ended by: Stopped by the user at a decision point",
    );
    expect(report).not.toContain("- Ended by: run defer");
    expect(report.match(/## End report/g)).toEqual(["## End report"]);
  });

  it("finishes an item whose only selected task is a completed build", () => {
    const [run] = runOfUnmet;
    if (run === undefined) throw new Error("Missing run fixture");
    const result = runEnd(
      ["finish", "030-unmet", "run_1", "tasks_completed", "--json"],
      [{ ...run, tasks: run.tasks.slice(0, 1) }],
    );
    expect(result.status).toBe(0);
    expect(git("show", "HEAD:.oxolotl/runs/030-unmet.md")).toContain(
      "- Ended by: All tasks completed without a verify step",
    );
  });
});
