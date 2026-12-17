import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import type {
  CanaryTask,
  FileChange,
  RunCheckouts,
} from "../../src/data/run-checkouts.contract/index.ts";
import type { RunReports } from "../../src/data/run-reports.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import type { Canary } from "../../src/logic/evolution.contract/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import type {
  Runner,
  RunTask,
  StoryRun,
  TaskExecution,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { noTaskCommands, untouched } from "./run-stubs.ts";

// Defers a run over the markdown and JSON stores of test/fixtures/run; a fake runner holds the
// story's run, a fake store keeps the reports it is given.
const projectDir = join(import.meta.dirname, "../fixtures/run");

function runnerWith(run: StoryRun | null): Runner {
  const refuse = async () => {
    throw new Error("defer changes nothing in the runner");
  };
  return {
    name: "fake",
    runsOf: async () => [],
    userMessages: async () => new Map(),
    taskExecutions: async (_runId, taskIds) =>
      new Map(
        taskIds.includes("task_030-unmet_fix-1")
          ? [
              [
                "task_030-unmet_fix-1",
                {
                  agent: "agent-a",
                  model: "model-b",
                  effort: "medium",
                  inputTokens: 10,
                  outputTokens: 4,
                  cacheReadTokens: 8,
                  cacheWriteTokens: 0,
                  cost: { unavailable: "agent did not report costs" },
                  durationMs: 480,
                  userMessages: 2,
                } satisfies TaskExecution,
              ],
              [
                "task_030-unmet_fix-2",
                {
                  agent: "agent-a",
                  model: "model-b",
                  effort: "medium",
                  inputTokens: 11,
                  outputTokens: 5,
                  cacheReadTokens: 7,
                  cacheWriteTokens: {
                    unavailable: "agent did not report cache write tokens",
                  },
                  cost: { unavailable: "agent did not report costs" },
                  durationMs: 180,
                  userMessages: 0,
                } satisfies TaskExecution,
              ],
            ]
          : [],
      ),
    ownSession: () => {
      throw new Error("defer needs no session of its own");
    },
    ...noTaskCommands,
    launchAgent: async () => {
      throw new Error("These tests start no single session.");
    },
    launchAgentInWorktree: async () => {
      throw new Error("These tests start no single session.");
    },
    installedAgents: async () => {
      throw new Error("These tests start no single session.");
    },
    defaultAgent: "agent-a",
    tasksOf: refuse,
    create: refuse,
    coordinatorClosed: refuse,
    startCoordinator: refuse,
    addTasks: refuse,
    runOf: async () => run,
  };
}

function reportStore(): RunReports & { saved: Map<string, string> } {
  const saved = new Map<string, string>();
  return {
    saved,
    load: async (story) => saved.get(story) ?? null,
    save: async (story, report) => {
      saved.set(story, report);
      return { file: `.oxolotl/runs/${story}.md`, commit: "c0ffee1" };
    },
  };
}

/** The test globs a project sets, and the changes its repository holds per commit range. */
type TestHistory = {
  tests: string[];
  changes: (from: string, to: string, globs: string[]) => FileChange[];
};

function defer(
  run: StoryRun | null,
  story: string,
  reports = reportStore(),
  history?: TestHistory,
  canaries: Canary[] = [],
  canaryTasks: CanaryTask[] | null = null,
) {
  const stored = createJsonProjectSettings({ projectDir });
  const settings =
    history === undefined
      ? stored
      : {
          ...stored,
          context: async () => ({
            ...(await stored.context()),
            tests: history.tests,
          }),
        };
  const checkouts: RunCheckouts = {
    ...untouched.checkouts,
    recordOf: async (runId) =>
      canaryTasks === null
        ? null
        : {
            runId,
            checkout: projectDir,
            coordinator: "term_1",
            branches: null,
            canaryTasks,
            setups: { coordinator: null, steps: {} },
          },
    ...(history === undefined
      ? {}
      : {
          fileChanges: async (from: string, to: string, globs: string[]) =>
            history.changes(from, to, globs),
        }),
  };
  return createRuns({
    ...untouched,
    checkouts,
    cli: cliName,
    work: createWork(
      createMarkdownWorkStore({
        projectDir,
        workDir: "reqs",
        checkouts: untouched.checkouts,
      }),
      createMarkdownDocumentStore({ projectDir }),
      () => "2026-11-24",
    ),
    pipelines: createPipelines(settings),
    settings,
    runner: runnerWith(run),
    reports,
    evolution: { canaries: async () => canaries },
  }).defer(story, "default");
}

const task = (
  title: string,
  state: RunTask["state"] = "completed",
): RunTask => ({
  taskId: `task_${title.replaceAll(" ", "_")}`,
  title,
  state,
  worker: null,
});

const runWith = (...rounds: RunTask[]): StoryRun => ({
  runId: "run_1",
  tasks: [task("030-unmet build"), task("030-unmet verify"), ...rounds],
});

const runAtLimit = runWith(
  task("030-unmet fix-1"),
  task("030-unmet verify-1"),
  task("030-unmet fix-2"),
  task("030-unmet verify-2"),
);

describe("run defer", () => {
  it("saves the end report of a run at its limit and names it", async () => {
    const reports = reportStore();
    expect(await defer(runAtLimit, "030-unmet", reports)).toEqual({
      story: "030-unmet",
      runId: "run_1",
      rounds: 2,
      report: { file: ".oxolotl/runs/030-unmet.md", commit: "c0ffee1" },
    });
    expect([...reports.saved.keys()]).toEqual(["030-unmet"]);
  });

  it("names met and open criteria, the rounds, and each fix task with its own measurements", async () => {
    const reports = reportStore();
    await defer(runAtLimit, "030-unmet", reports);
    const report = reports.saved.get("030-unmet");
    expect(report).toContain("- Ended by: run defer\n- Fix rounds: 2 of 2");
    expect(report).toContain(
      "- [x] Met criterion\n- [ ] Open criterion\n  - unmet: the open criterion still fails",
    );
    expect(report).toContain(
      "- task_030-unmet_fix-1 030-unmet fix-1 (completed) | Step: fix-1 | Role: fix | Agent: agent-a | Model: model-b | Effort: medium | Input: 10 tokens | Output: 4 tokens | Cache read: 8 tokens | Cache write: 0 tokens | Cost: not available (agent did not report costs) | Duration: 480 ms | User messages: 2\n",
    );
    expect(report).toContain(
      "- task_030-unmet_verify-1 030-unmet verify-1 (completed) | Step: verify-1 | Role: verify",
    );
    expect(report).toContain(
      "- task_030-unmet_fix-2 030-unmet fix-2 (completed) | Step: fix-2 | Role: fix",
    );
    expect(report).toContain(
      "Cache read: 7 tokens | Cache write: not available (agent did not report cache write tokens)",
    );
    expect(report).toContain(
      "- task_030-unmet_verify-2 030-unmet verify-2 (completed) | Step: verify-2 | Role: verify",
    );
  });

  it("shows both cache values as not available for a task no worker started", async () => {
    const reports = reportStore();
    await defer(
      runWith(task("030-unmet verify-1", "open")),
      "030-unmet",
      reports,
    );
    expect(reports.saved.get("030-unmet")).toContain(
      "- task_030-unmet_verify-1 030-unmet verify-1 (open) | Cache read: not available (runner found no dispatch for the task) | Cache write: not available (runner found no dispatch for the task)\n",
    );
  });

  const canary = (step: string, since: string): Canary => ({
    step,
    change: { model: "model-c" },
    share: 2,
    since,
  });
  const canaryTask = (
    title: string,
    since: string,
    version: CanaryTask["version"],
  ): CanaryTask => ({
    taskId: `task_${title.replaceAll(" ", "_")}`,
    step: title.split(" ")[1]?.replace(/-\d+$/, "") ?? "",
    since,
    version,
  });

  it.each([
    {
      case: "every task of the step got one version",
      tasks: [
        canaryTask("030-unmet build", "2026-12-07", "live"),
        canaryTask("030-unmet fix-1", "2026-12-07", "candidate"),
        canaryTask("030-unmet fix-2", "2026-12-07", "candidate"),
      ],
      lines:
        "- Canary of build since 2026-12-07: live\n- Canary of fix since 2026-12-07: candidate\n",
    },
    {
      case: "the canary started after the build and the first fix round",
      tasks: [canaryTask("030-unmet fix-2", "2026-12-07", "candidate")],
      lines: "- Canary of fix since 2026-12-07: mixed\n",
    },
    {
      case: "the canary started after every task, though it runs now",
      tasks: [],
      lines: "",
    },
  ])(
    "names the version each canary gave the item's tasks when they were created: $case",
    async ({ tasks, lines }) => {
      const reports = reportStore();
      await defer(
        runAtLimit,
        "030-unmet",
        reports,
        undefined,
        [canary("build", "2026-12-07"), canary("fix", "2026-12-07")],
        tasks,
      );
      expect(reports.saved.get("030-unmet")).toContain(
        `- Fix rounds: 2 of 2\n${lines}\n### Criteria`,
      );
    },
  );

  it("names the version of a canary that ended before the run did", async () => {
    const reports = reportStore();
    await defer(
      runAtLimit,
      "030-unmet",
      reports,
      undefined,
      [],
      [canaryTask("030-unmet build", "2026-12-06", "candidate")],
    );
    expect(reports.saved.get("030-unmet")).toContain(
      "- Fix rounds: 2 of 2\n- Canary of build since 2026-12-06: candidate\n\n",
    );
  });

  it("names the version unknown when this clone keeps no record of the run", async () => {
    const reports = reportStore();
    await defer(runAtLimit, "030-unmet", reports, undefined, [
      canary("fix", "2026-12-07"),
    ]);
    expect(reports.saved.get("030-unmet")).toContain(
      "- Fix rounds: 2 of 2\n- Canary of fix since 2026-12-07: unknown, this clone keeps no record of the run run_1\n\n",
    );
  });

  it("keeps the verifier's findings and adds the end report after them", async () => {
    const reports = reportStore();
    reports.saved.set("030-unmet", "# Findings\n\n- The parser leaks.\n");
    await defer(runAtLimit, "030-unmet", reports);
    const first = reports.saved.get("030-unmet");
    expect(first).toMatch(
      /^# Findings\n\n- The parser leaks\.\n\n<!-- end-report:start -->\n## End report\n/,
    );
    await defer(runAtLimit, "030-unmet", reports);
    expect(reports.saved.get("030-unmet")).toBe(first);
  });

  it.each([
    {
      phase: "before the first verdict",
      story: "010-ready",
      tasks: [task("010-ready build", "open")],
      rounds: 0,
    },
    {
      phase: "before any fix round",
      story: "030-unmet",
      tasks: runWith().tasks,
      rounds: 0,
    },
    {
      phase: "during a fix round",
      story: "030-unmet",
      tasks: runWith(
        task("030-unmet fix-1", "open"),
        task("030-unmet verify-1", "open"),
      ).tasks,
      rounds: 1,
    },
    {
      phase: "after a failed fix task",
      story: "030-unmet",
      tasks: runWith(
        task("030-unmet fix-1", "failed"),
        task("030-unmet verify-1", "open"),
      ).tasks,
      rounds: 1,
    },
    {
      phase: "after a verdict while a later task is open",
      story: "040-verified",
      tasks: [task("040-verified review", "open")],
      rounds: 0,
    },
  ])("defers $phase", async ({ story, tasks, rounds }) => {
    const reports = reportStore();
    await expect(
      defer({ runId: "run_1", tasks }, story, reports),
    ).resolves.toMatchObject({ story, runId: "run_1", rounds });
    expect(reports.saved.get(story)).toContain("## End report");
  });

  it("lists the existing test files the build changed or removed, from the parent of built to built", async () => {
    const reports = reportStore();
    const asked: string[][] = [];
    await defer(runAtLimit, "030-unmet", reports, {
      tests: ["test/**"],
      changes: (from, to, globs) => {
        asked.push([from, to, ...globs]);
        return [
          { file: "test/a.test.ts", change: "changed", removed: 3, added: 1 },
          { file: "test/b.test.ts", change: "removed", removed: 40, added: 0 },
          { file: "test/c.test.ts", change: "added", removed: 0, added: 12 },
          { file: "test/d.bin", change: "changed", removed: null, added: null },
        ];
      },
    });
    expect(asked).toEqual([["abc1234^", "abc1234", "test/**"]]);
    expect(reports.saved.get("030-unmet")).toContain(
      "### Changed tests\n\nLimited comparison: no build start recorded. Only the last build commit is shown.\n\n- test/a.test.ts: changed, 3 lines removed, 1 added\n- test/b.test.ts: removed, 40 lines removed, 0 added\n- test/d.bin: changed, binary\n\n### Tasks",
    );
  });

  it.each([
    {
      case: "the build changed no existing test file",
      story: "030-unmet",
      history: { tests: ["test/**"], changes: () => [] },
      section:
        "Limited comparison: no build start recorded. Only the last build commit is shown.\n\n(none)",
    },
    {
      case: "the item records no build",
      story: "010-ready",
      history: { tests: ["test/**"], changes: () => [] },
      section: "(no build recorded)",
    },
    {
      case: "the project sets no test globs",
      story: "030-unmet",
      history: undefined,
      section:
        "The test globs are not set: write `tests` into .oxolotl/oxolotl.json to list the test files a build changed or removed.",
    },
  ])(
    "says so in the changed tests when $case",
    async ({ story, history, section }) => {
      const reports = reportStore();
      await defer(
        { runId: "run_1", tasks: [task(`${story} build`, "open")] },
        story,
        reports,
        history,
      );
      expect(reports.saved.get(story)).toContain(
        `### Changed tests\n\n${section}\n\n### Tasks`,
      );
    },
  );

  it("refuses an unmet story without a run", async () => {
    await expect(defer(null, "030-unmet")).rejects.toThrow(
      /no run of 030-unmet/,
    );
  });
});
