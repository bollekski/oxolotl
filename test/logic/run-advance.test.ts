import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cliName } from "../../src/cross-cutting/product.model/index.ts";
import { createMarkdownDocumentStore } from "../../src/data/document-store.markdown/index.ts";
import type { ProjectSettings } from "../../src/data/project-settings.contract/index.ts";
import { createJsonProjectSettings } from "../../src/data/project-settings.json/index.ts";
import {
  type CanaryTask,
  NO_SETUPS,
  type RunSetups,
} from "../../src/data/run-checkouts.contract/index.ts";
import type { RunReports } from "../../src/data/run-reports.contract/index.ts";
import { createMarkdownWorkStore } from "../../src/data/work-store.markdown/index.ts";
import type { AgentCatalog } from "../../src/logic/agent-catalog.contract/index.ts";
import type { Canary } from "../../src/logic/evolution.contract/index.ts";
import { createPipelines, createRuns } from "../../src/logic/pipeline/index.ts";
import { PipelineError } from "../../src/logic/pipeline.contract/index.ts";
import type {
  PlannedTask,
  Runner,
  RunTask,
  StoryRun,
} from "../../src/logic/runner.contract/index.ts";
import { createWork } from "../../src/logic/work/index.ts";
import { pluginCli, untouched } from "./run-stubs.ts";

// Decides after a verify over the markdown and JSON stores of test/fixtures/run; a fake runner
// holds the story's run and keeps the tasks advance adds.
const projectDir = join(import.meta.dirname, "../fixtures/run");

// The fixture's records name no real commit: at the build's commit they carried no earlier build,
// so every fix round counts as one that changed code.
const noHistory = { ...untouched.checkouts, fileAt: async () => null };

const noReports: RunReports = {
  load: async () => {
    throw new Error("no run report is read");
  },
  save: async () => {
    throw new Error("advance saves no run report");
  },
};

type Added = { runId: string; from: string; tasks: PlannedTask[] };

function runnerWith(run: StoryRun | null): Runner & { added: Added[] } {
  const added: Added[] = [];
  return {
    added,
    taskExecutions: async () => new Map(),
    runsOf: async () => [],
    userMessages: async () => new Map(),
    ownHandleInShell: "$SELF",
    launchAgent: async () => {
      throw new Error("These tests start no single session.");
    },
    launchAgentInWorktree: async () => {
      throw new Error("These tests start no single session.");
    },
    installedAgents: async () => {
      throw new Error("These tests start no single session.");
    },
    coordinatorClosed: async () => {
      throw new Error("advance asks no coordinator");
    },
    defaultAgent: "agent-a",
    tasksOf: async () => {
      throw new Error("advance lists no run by id");
    },
    create: async () => {
      throw new Error("advance creates no run");
    },
    startCoordinator: async () => {
      throw new Error("advance starts no coordinator");
    },
    runOf: async () => run,
    addTasks: async (runId, from, tasks) => {
      added.push({ runId, from, tasks });
      return tasks.map((task, index) => ({
        key: task.key,
        taskId: `task_new_${index + 1}`,
      }));
    },
  };
}

function advance(
  runner: Runner,
  story: string,
  settings: ProjectSettings = createJsonProjectSettings({ projectDir }),
  cli = cliName,
  canaries: Canary[] = [],
  canaryTasks: CanaryTask[][] = [],
  setups: RunSetups = NO_SETUPS,
  agents: Pick<AgentCatalog, "skillInvocation"> = untouched.agents,
) {
  const work = createWork(
    createMarkdownWorkStore({
      projectDir,
      workDir: "reqs",
      checkouts: noHistory,
    }),
    createMarkdownDocumentStore({ projectDir }),
    () => "2026-11-24",
    settings,
  );
  return createRuns({
    ...untouched,
    cli,
    work,
    pipelines: createPipelines(settings),
    settings,
    runner,
    agents,
    reports: noReports,
    evolution: { canaries: async () => canaries },
    checkouts: {
      ...untouched.checkouts,
      recordOf: async (runId) =>
        runId === "run_1"
          ? {
              runId,
              checkout: projectDir,
              coordinator: "term_7",
              branches: null,
              canaryTasks: [],
              setups,
            }
          : null,
      recordCanaryTasks: async (runId, tasks) => {
        if (runId !== "run_1") throw new Error(`no record of ${runId}`);
        canaryTasks.push(tasks);
      },
    },
  }).advance(story, "default", "term_7");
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

const startedRun = (...more: RunTask[]): StoryRun => ({
  runId: "run_1",
  tasks: [task("030-unmet build"), task("030-unmet verify"), ...more],
});

describe("run advance", () => {
  it("adds nothing and reports done for a verified story", async () => {
    const runner = runnerWith(null);
    expect(await advance(runner, "040-verified")).toEqual({
      story: "040-verified",
      outcome: "done",
      mergeSkill: null,
      coach: null,
    });
    expect(runner.added).toEqual([]);
  });

  it("adds a fix task and a verify task after it for an unmet story below the limit", async () => {
    const runner = runnerWith(startedRun());
    expect(await advance(runner, "030-unmet")).toEqual({
      story: "030-unmet",
      outcome: "fix_round",
      round: 1,
      limit: 2,
      tasks: [
        {
          step: "fix",
          taskId: "task_new_1",
          title: "030-unmet fix-1",
          story: "030-unmet",
        },
        {
          step: "verify",
          taskId: "task_new_2",
          title: "030-unmet verify-1",
          story: "030-unmet",
        },
      ],
    });
    const [added] = runner.added;
    expect(added?.runId).toBe("run_1");
    expect(added?.from).toBe("term_7");
    expect(
      added?.tasks.map(({ key, title, deps }) => ({ key, title, deps })),
    ).toEqual([
      { key: "fix-1", title: "030-unmet fix-1", deps: [] },
      { key: "verify-1", title: "030-unmet verify-1", deps: ["fix-1"] },
    ]);
  });

  it("uses the fix mapping for a fix and the verify mapping for its next check", async () => {
    const runner = runnerWith(startedRun());
    const settings = createJsonProjectSettings({ projectDir });
    await advance(runner, "030-unmet", {
      ...settings,
      context: async () => ({
        ...(await settings.context()),
        skills: { story: "repair", fix: "other", verify: "check" },
      }),
    });
    const [fix, verify] = runner.added[0]?.tasks ?? [];
    expect(fix?.brief).toMatch(/^\/other\n\n/);
    expect(verify?.brief).toMatch(/^\/check\n\n/);
  });

  it("calls the fix skill in the syntax of the fix agent the run's start set", async () => {
    const runner = runnerWith(startedRun());
    const agents = {
      skillInvocation: (agent: string, skill: string) =>
        agent === "codex" ? `$${skill}` : `/${skill}`,
    };
    const settings = createJsonProjectSettings({ projectDir });
    await advance(
      runner,
      "030-unmet",
      {
        ...settings,
        context: async () => ({
          ...(await settings.context()),
          skills: { fix: "repair" },
        }),
      },
      undefined,
      [],
      [],
      {
        coordinator: null,
        steps: { fix: { agent: "codex", model: null, effort: null } },
      },
      agents,
    );
    expect(runner.added[0]?.tasks[0]?.brief).toMatch(/^\$repair\n\n/);
  });

  it.each([
    [2, "candidate", true],
    [4, "live", false],
  ])(
    "gives the fix round the candidate of a canary of the fix step with share %i, and the run's record keeps %s",
    async (share, version, candidate) => {
      const runner = runnerWith(startedRun());
      const recorded: CanaryTask[][] = [];
      await advance(
        runner,
        "030-unmet",
        undefined,
        undefined,
        [
          {
            step: "fix",
            change: { brief: "Fix with the candidate's brief." },
            share,
            since: "2026-12-07",
          },
        ],
        recorded,
      );
      const [fix] = runner.added[0]?.tasks ?? [];
      expect(fix?.brief.includes("Fix with the candidate's brief.")).toBe(
        candidate,
      );
      expect(recorded).toEqual([
        [{ taskId: "task_new_1", step: "fix", since: "2026-12-07", version }],
      ]);
    },
  );

  it("calls the CLI in the fix and verify briefs with the command the host gives", async () => {
    const runner = runnerWith(startedRun());
    await advance(
      runner,
      "030-unmet",
      createJsonProjectSettings({ projectDir }),
      pluginCli,
    );
    const [fix, verify] = runner.added[0]?.tasks ?? [];
    expect(fix?.brief).toContain(`\`${pluginCli} built 030-unmet\``);
    expect(verify?.brief).toContain(
      `\`${pluginCli} verified 030-unmet --by verify\``,
    );
    expect(`${fix?.brief}${verify?.brief}`).not.toContain(`\`${cliName} `);
  });

  it("briefs the fix task with the story and its open criteria in the project's language", async () => {
    const runner = runnerWith(startedRun());
    await advance(runner, "030-unmet");
    const fix = runner.added[0]?.tasks[0];
    expect(fix?.brief).toMatch(/^Write everything in the language de\./);
    expect(fix?.brief).toContain("030-unmet: Unmet story");
    expect(fix?.brief).toContain("- [ ] Open criterion");
  });

  it("ends the fix brief with recording the build and the verify brief with the verdict", async () => {
    const runner = runnerWith(startedRun());
    await advance(runner, "030-unmet");
    const [fix, verify] = runner.added[0]?.tasks ?? [];
    expect(fix?.brief).toContain("oxo built 030-unmet");
    expect(verify?.brief).toContain("oxo verified 030-unmet --by verify");
  });

  it("tells the fix task to read the findings in the run's report", async () => {
    const runner = runnerWith(startedRun());
    await advance(runner, "030-unmet");
    const fix = runner.added[0]?.tasks[0];
    expect(fix?.brief).toContain(
      "The findings are in .oxolotl/runs/030-unmet.md, the open criteria carry",
    );
    expect(fix?.brief).toContain("`oxo show 030-unmet --json`");
    expect(fix?.brief).toContain("oxo criterion 030-unmet <n> --evidence");
    expect(fix?.brief).not.toContain("reqs/");
  });

  it("tells the fix builder to ask for clarification and wait for the answer", async () => {
    const runner = runnerWith(startedRun());
    await advance(runner, "030-unmet");
    const fix = runner.added[0]?.tasks[0];
    expect(fix?.brief).toMatch(
      /Ask the user in this terminal .*the findings leave the expected behavior unclear .* and wait for the answer before continuing the work or recording the build\./,
    );
  });

  it("treats a verdict changes like an unmet criterion, also with every criterion ticked", async () => {
    const dir = await mkdtemp(join(tmpdir(), "oxolotl-changes-"));
    await cp(projectDir, dir, { recursive: true });
    await writeFile(
      join(dir, "reqs/040-verified.md"),
      "---\ntype: story\nbuilt: abc1234\nchanges: abc1234 verifier\n---\n# Reviewed\n\n- [x] Met\n",
    );
    const runner = runnerWith({
      runId: "run_1",
      tasks: [task("040-verified build"), task("040-verified verify")],
    });
    const settings = createJsonProjectSettings({ projectDir: dir });
    const advanced = await createRuns({
      ...untouched,
      cli: cliName,
      work: createWork(
        createMarkdownWorkStore({
          projectDir: dir,
          workDir: "reqs",
          checkouts: noHistory,
        }),
        createMarkdownDocumentStore({ projectDir: dir }),
        () => "2026-11-24",
      ),
      pipelines: createPipelines(settings),
      settings,
      runner,
      reports: noReports,
    }).advance("040-verified", "default", "term_7");
    expect(advanced).toMatchObject({ outcome: "fix_round", round: 1 });
    await rm(dir, { recursive: true, force: true });
  });

  it("counts the rounds from the run's task titles", async () => {
    const runner = runnerWith(
      startedRun(task("030-unmet fix-1"), task("030-unmet verify-1")),
    );
    const advanced = await advance(runner, "030-unmet");
    expect(advanced).toMatchObject({ outcome: "fix_round", round: 2 });
    expect(runner.added[0]?.tasks.map((planned) => planned.title)).toEqual([
      "030-unmet fix-2",
      "030-unmet verify-2",
    ]);
  });

  it("adds no further round while the latest round's verify has not completed", async () => {
    const runner = runnerWith(
      startedRun(task("030-unmet fix-1"), task("030-unmet verify-1", "open")),
    );
    expect(await advance(runner, "030-unmet")).toEqual({
      story: "030-unmet",
      outcome: "round_open",
      round: 1,
    });
    expect(runner.added).toEqual([]);
  });

  it("decides nothing for a verified story while a later verify step of its run is open", async () => {
    const runner = runnerWith({
      runId: "run_1",
      tasks: [
        task("040-verified build"),
        task("040-verified verify"),
        task("040-verified review", "open"),
      ],
    });
    expect(await advance(runner, "040-verified")).toEqual({
      story: "040-verified",
      outcome: "tasks_open",
      openTasks: ["040-verified review"],
    });
  });

  it("adds no fix round for an unmet story while a later verify step of its run is open", async () => {
    const runner = runnerWith(startedRun(task("030-unmet review", "open")));
    expect(await advance(runner, "030-unmet")).toEqual({
      story: "030-unmet",
      outcome: "tasks_open",
      openTasks: ["030-unmet review"],
    });
    expect(runner.added).toEqual([]);
  });

  it("refuses to decide while a task of the item's run failed", async () => {
    const runner = runnerWith(startedRun(task("030-unmet review", "failed")));
    await expect(advance(runner, "030-unmet")).rejects.toThrow(
      /"030-unmet review" in the run run_1 failed/,
    );
  });

  it("adds nothing at the limit and reports the open criteria", async () => {
    const runner = runnerWith(
      startedRun(
        task("030-unmet fix-1"),
        task("030-unmet verify-1"),
        task("030-unmet fix-2"),
        task("030-unmet verify-2"),
      ),
    );
    expect(await advance(runner, "030-unmet")).toEqual({
      story: "030-unmet",
      outcome: "limit_reached",
      limit: 2,
      openCriteria: ["Open criterion"],
    });
    expect(runner.added).toEqual([]);
  });

  it("reports the limit at once for a pipeline without fix rounds", async () => {
    const json = createJsonProjectSettings({ projectDir });
    const settings: ProjectSettings = {
      ...json,
      pipelines: async () => [
        {
          name: "default",
          file: ".oxolotl/pipelines/default.json",
          coordinator: { agent: null, model: null, effort: null },
          steps: [
            { step: "build", deps: [] },
            { step: "verify", deps: ["build"] },
          ],
          fix: null,
          merge: "human",
        },
      ],
    };
    const runner = runnerWith(startedRun());
    expect(await advance(runner, "030-unmet", settings)).toEqual({
      story: "030-unmet",
      outcome: "limit_reached",
      limit: 0,
      openCriteria: ["Open criterion"],
    });
    expect(runner.added).toEqual([]);
  });

  it("refuses a story without a verdict and names its delivery", async () => {
    await expect(
      advance(runnerWith(startedRun()), "010-ready"),
    ).rejects.toThrow(/010-ready has no verdict: its delivery is open/);
  });

  it("refuses a round whose verify task failed instead of waiting for it for good", async () => {
    const runner = runnerWith(
      startedRun(task("030-unmet fix-1"), task("030-unmet verify-1", "failed")),
    );
    await expect(advance(runner, "030-unmet")).rejects.toThrow(
      /"030-unmet verify-1" of round 1 in the run run_1 failed/,
    );
    expect(runner.added).toEqual([]);
  });

  it("refuses a round whose fix task failed, which keeps its verify task from starting", async () => {
    const runner = runnerWith(
      startedRun(
        task("030-unmet fix-1", "failed"),
        task("030-unmet verify-1", "open"),
      ),
    );
    await expect(advance(runner, "030-unmet")).rejects.toThrow(
      /"030-unmet fix-1" of round 1 in the run run_1 failed/,
    );
  });

  it("refuses a fix task title without a round number instead of skipping it", async () => {
    const runner = runnerWith(startedRun(task("030-unmet fix-x")));
    await expect(advance(runner, "030-unmet")).rejects.toThrow(
      /"030-unmet fix-x", whose title looks like a fix task but carries no round number/,
    );
  });

  it("refuses an unknown pipeline even for a verified story", async () => {
    const runner = runnerWith(null);
    const advanced = createRuns({
      ...untouched,
      cli: cliName,
      work: createWork(
        createMarkdownWorkStore({
          projectDir,
          workDir: "reqs",
          checkouts: noHistory,
        }),
        createMarkdownDocumentStore({ projectDir }),
        () => "2026-11-24",
      ),
      pipelines: createPipelines(createJsonProjectSettings({ projectDir })),
      settings: createJsonProjectSettings({ projectDir }),
      runner,
      reports: noReports,
    }).advance("040-verified", "absent", "term_7");
    await expect(advanced).rejects.toThrow(PipelineError);
  });

  it("refuses an unmet story without a run", async () => {
    const advanced = advance(runnerWith(null), "030-unmet");
    await expect(advanced).rejects.toThrow(PipelineError);
    await expect(advanced).rejects.toThrow(/no run of 030-unmet/);
  });
});
