import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import type { RunReports } from "../../src/data/run-reports.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import type {
  Runner,
  RunTask,
  StoryRun,
  TaskExecution,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { untouched } from "./run-stubs.ts";

// Defers a run over the markdown and JSON stores of test/fixtures/run; a fake runner holds the
// story's run, a fake store keeps the reports it is given.
const projectDir = join(import.meta.dirname, "../fixtures/run");

function runnerWith(run: StoryRun | null): Runner {
  const refuse = async () => {
    throw new Error("defer changes nothing in the runner");
  };
  return {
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
                  cacheTokens: 0,
                  cost: { unavailable: "agent did not report costs" },
                  durationMs: 480,
                } satisfies TaskExecution,
              ],
            ]
          : [],
      ),
    ownHandleInShell: "$SELF",
    launchAgent: async () => {
      throw new Error("These tests start no single session.");
    },
    launchAgentInWorktree: async () => {
      throw new Error("These tests start no single session.");
    },
    agentChoices: {},
    skillInvocation: (_agent, skill) => `/${skill}`,
    agentSkills: () => {
      throw new Error("Defer installs no skills.");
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

function defer(run: StoryRun | null, story: string, reports = reportStore()) {
  const settings = createJsonProjectSettings({ projectDir });
  return createRuns({
    ...untouched,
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
      "- task_030-unmet_fix-1 030-unmet fix-1 (completed) | Step: fix-1 | Role: fix | Agent: agent-a | Model: model-b | Effort: medium | Input: 10 tokens | Output: 4 tokens | Cache: 0 tokens | Cost: nicht verfügbar (agent did not report costs) | Duration: 480 ms\n",
    );
    expect(report).toContain(
      "- task_030-unmet_verify-1 030-unmet verify-1 (completed) | Step: verify-1 | Role: verify",
    );
    expect(report).toContain(
      "- task_030-unmet_fix-2 030-unmet fix-2 (completed) | Step: fix-2 | Role: fix",
    );
    expect(report).toContain(
      "- task_030-unmet_verify-2 030-unmet verify-2 (completed) | Step: verify-2 | Role: verify",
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

  it("refuses an unmet story without a run", async () => {
    await expect(defer(null, "030-unmet")).rejects.toThrow(
      /no run of 030-unmet/,
    );
  });
});
